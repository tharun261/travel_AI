from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

import httpx
from fastapi import FastAPI, HTTPException, Query, Request, Response
from fastapi.middleware.cors import CORSMiddleware

from app.auth import (
    SESSION_COOKIE_NAME,
    SESSION_TTL_SECONDS,
    AuthError,
    AuthStore,
    AuthenticatedUser,
    LoginRequest,
    SignUpRequest,
)
from app.config import Settings, get_settings
from app.geoapify import GeoapifyError, GeoapifyPlacesService
from app.ollama import OllamaError, OllamaService
from app.schemas import (
    ChatRequest,
    ChatResponse,
    MoodPlaceSearchResponse,
    PlaceDetails,
    PlaceSearchResponse,
    TripPlanRequest,
    TripPlanResponse,
    TripRouteResponse,
)


def create_app(
    settings: Settings | None = None,
    http_client: httpx.AsyncClient | None = None,
) -> FastAPI:
    app_settings = settings or get_settings()

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
        if app.state.http_client is None:
            async with httpx.AsyncClient(
                timeout=app_settings.request_timeout_seconds
            ) as client:
                app.state.http_client = client
                yield
        else:
            yield

    application = FastAPI(
        title="TravelMate API",
        description="Geoapify, Google Places enrichment, and Ollama services for TravelMate AI.",
        version="1.0.0",
        lifespan=lifespan,
    )
    application.state.settings = app_settings
    application.state.http_client = http_client
    application.add_middleware(
        CORSMiddleware,
        allow_origins=app_settings.allowed_frontend_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type"],
    )

    @application.get("/health")
    async def health(request: Request) -> dict[str, object]:
        configured: Settings = request.app.state.settings
        return {
            "status": "ok",
            "integrations": {
                "geoapify_configured": bool(
                    configured.geoapify_api_key.strip()
                ),
                "google_places_enrichment_configured": bool(
                    configured.google_maps_api_key.strip()
                ),
                "ollama_model": configured.ollama_model,
                "ollama_base_url": configured.ollama_base_url,
            },
        }

    @application.post(
        "/api/auth/signup",
        response_model=AuthenticatedUser,
        status_code=201,
    )
    def sign_up(
        body: SignUpRequest,
        request: Request,
        response: Response,
    ) -> AuthenticatedUser:
        store = AuthStore(request.app.state.settings.auth_database_path)
        try:
            user, token = store.sign_up(body)
        except AuthError as error:
            raise HTTPException(
                status_code=error.status_code, detail=error.detail
            ) from error
        response.set_cookie(
            key=SESSION_COOKIE_NAME,
            value=token,
            httponly=True,
            secure=request.url.scheme == "https",
            samesite="lax",
            max_age=SESSION_TTL_SECONDS,
            path="/",
        )
        return user

    @application.post(
        "/api/auth/login", response_model=AuthenticatedUser
    )
    def sign_in(
        body: LoginRequest,
        request: Request,
        response: Response,
    ) -> AuthenticatedUser:
        store = AuthStore(request.app.state.settings.auth_database_path)
        try:
            user, token = store.sign_in(body.identifier, body.password)
        except AuthError as error:
            raise HTTPException(
                status_code=error.status_code, detail=error.detail
            ) from error
        response.set_cookie(
            key=SESSION_COOKIE_NAME,
            value=token,
            httponly=True,
            secure=request.url.scheme == "https",
            samesite="lax",
            max_age=SESSION_TTL_SECONDS,
            path="/",
        )
        return user

    @application.get("/api/auth/me", response_model=AuthenticatedUser)
    def current_user(request: Request) -> AuthenticatedUser:
        store = AuthStore(request.app.state.settings.auth_database_path)
        user = store.get_user(request.cookies.get(SESSION_COOKIE_NAME))
        if user is None:
            raise HTTPException(status_code=401, detail="Sign in required.")
        return user

    @application.post("/api/auth/logout", status_code=204)
    def sign_out(request: Request, response: Response) -> Response:
        store = AuthStore(request.app.state.settings.auth_database_path)
        store.sign_out(request.cookies.get(SESSION_COOKIE_NAME))
        response.delete_cookie(
            key=SESSION_COOKIE_NAME,
            httponly=True,
            secure=request.url.scheme == "https",
            samesite="lax",
            path="/",
        )
        response.status_code = 204
        return response

    @application.get(
        "/api/places/search", response_model=PlaceSearchResponse
    )
    async def search_places(
        request: Request,
        destination: str = Query(min_length=2, max_length=160),
        radius_km: float = Query(default=10, ge=1, le=100),
        india_query: str = Query(
            default="Taj Mahal",
            min_length=2,
            max_length=120,
        ),
        include_india_discovery: bool = True,
    ) -> PlaceSearchResponse:
        try:
            response = await GeoapifyPlacesService(
                request.app.state.http_client,
                request.app.state.settings,
            ).search(
                destination=destination,
                radius_km=radius_km,
                india_query=india_query,
                include_india_discovery=include_india_discovery,
            )
        except GeoapifyError as error:
            raise HTTPException(
                status_code=error.status_code, detail=str(error)
            ) from error
        return PlaceSearchResponse(**response)

    @application.get(
        "/api/places/recommendations",
        response_model=MoodPlaceSearchResponse,
    )
    async def recommend_places(
        request: Request,
        destination: str = Query(min_length=2, max_length=160),
        radius_km: float = Query(default=25, ge=1, le=100),
        mood: list[str] = Query(default=[]),
    ) -> MoodPlaceSearchResponse:
        try:
            response = await GeoapifyPlacesService(
                request.app.state.http_client,
                request.app.state.settings,
            ).recommend_for_moods(
                destination=destination,
                radius_km=radius_km,
                moods=mood,
            )
        except GeoapifyError as error:
            raise HTTPException(
                status_code=error.status_code, detail=str(error)
            ) from error
        return MoodPlaceSearchResponse(**response)

    @application.get(
        "/api/places/{place_id}", response_model=PlaceDetails
    )
    async def place_details(
        place_id: str,
        request: Request,
    ) -> PlaceDetails:
        if not place_id.strip() or len(place_id) > 256:
            raise HTTPException(status_code=422, detail="Invalid Geoapify place ID.")
        try:
            return await GeoapifyPlacesService(
                request.app.state.http_client,
                request.app.state.settings,
            ).get_details(place_id)
        except GeoapifyError as error:
            raise HTTPException(
                status_code=error.status_code, detail=str(error)
            ) from error

    @application.get(
        "/api/trips/route", response_model=TripRouteResponse
    )
    async def trip_route(
        request: Request,
        origin: str = Query(min_length=2, max_length=160),
        destination: str = Query(min_length=2, max_length=160),
    ) -> TripRouteResponse:
        if not origin.strip() or not destination.strip():
            raise HTTPException(
                status_code=422,
                detail="Origin and destination cannot be blank.",
            )
        try:
            return await GeoapifyPlacesService(
                request.app.state.http_client,
                request.app.state.settings,
            ).driving_route(origin=origin, destination=destination)
        except GeoapifyError as error:
            raise HTTPException(
                status_code=error.status_code, detail=str(error)
            ) from error

    @application.post("/api/chat", response_model=ChatResponse)
    async def chat(
        body: ChatRequest,
        request: Request,
    ) -> ChatResponse:
        if not body.message.strip() or not body.destination.strip():
            raise HTTPException(
                status_code=422,
                detail="Message and destination cannot be blank.",
            )
        try:
            response = await OllamaService(
                request.app.state.http_client,
                request.app.state.settings,
            ).reply(body)
        except OllamaError as error:
            raise HTTPException(
                status_code=error.status_code, detail=str(error)
            ) from error
        return ChatResponse(**response)

    @application.post("/api/trips/plan", response_model=TripPlanResponse)
    async def plan_trip(
        body: TripPlanRequest,
        request: Request,
    ) -> TripPlanResponse:
        try:
            itinerary = await OllamaService(
                request.app.state.http_client,
                request.app.state.settings,
            ).plan(body)
        except OllamaError as error:
            raise HTTPException(
                status_code=error.status_code, detail=str(error)
            ) from error
        return TripPlanResponse(
            itinerary=itinerary,
            model=request.app.state.settings.ollama_model,
        )

    return application


app = create_app()
