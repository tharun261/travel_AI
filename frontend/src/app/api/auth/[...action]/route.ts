const authActions = new Set(["signup", "login", "me", "logout"]);

async function proxyAuthRequest(
  request: Request,
  context: { params: Promise<{ action: string[] }> },
) {
  const { action } = await context.params;
  const endpoint = action.join("/");
  if (!authActions.has(endpoint)) {
    return Response.json({ detail: "Not found." }, { status: 404 });
  }

  const backendUrl = (
    process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://127.0.0.1:8000"
  ).replace(/\/+$/, "");
  const headers = new Headers();
  const contentType = request.headers.get("content-type");
  const cookie = request.headers.get("cookie");
  if (contentType) headers.set("content-type", contentType);
  if (cookie) headers.set("cookie", cookie);

  let upstream: Response;
  try {
    upstream = await fetch(`${backendUrl}/api/auth/${endpoint}`, {
      method: request.method,
      headers,
      body: request.method === "GET" ? undefined : await request.text(),
      cache: "no-store",
    });
  } catch {
    return Response.json(
      { detail: "The authentication service is unavailable. Try again shortly." },
      { status: 502 },
    );
  }

  const responseHeaders = new Headers({
    "Cache-Control": "no-store",
    "Content-Type": upstream.headers.get("content-type") ?? "application/json",
  });
  const setCookie = upstream.headers.get("set-cookie");
  if (setCookie) responseHeaders.set("set-cookie", setCookie);
  return new Response(upstream.body, {
    status: upstream.status,
    headers: responseHeaders,
  });
}

export const GET = proxyAuthRequest;
export const POST = proxyAuthRequest;
