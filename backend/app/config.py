from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


BACKEND_ROOT = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=BACKEND_ROOT / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    geoapify_api_key: str = ""
    google_maps_api_key: str = ""
    ollama_base_url: str = "http://127.0.0.1:11434"
    ollama_model: str = "qwen2.5:3b"
    ollama_timeout_seconds: float = 180.0
    frontend_origins: str = "http://localhost:3000,http://127.0.0.1:3000"
    lesser_known_max_reviews: int = 500
    request_timeout_seconds: float = 20.0
    auth_database_path: Path = BACKEND_ROOT / "travelmate.sqlite3"

    @property
    def allowed_frontend_origins(self) -> list[str]:
        return [
            origin.strip()
            for origin in self.frontend_origins.split(",")
            if origin.strip()
        ]


@lru_cache
def get_settings() -> Settings:
    return Settings()
