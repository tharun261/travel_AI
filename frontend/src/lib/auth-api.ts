export type AuthUser = {
  id: string;
  name: string;
  place: string;
  date_of_birth: string;
  age: number;
  gender: "woman" | "man" | "non_binary" | "prefer_not_to_say";
  identifier: string;
  identifier_type: "email" | "phone";
};

export class AuthApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "AuthApiError";
  }
}

export async function requestAuth<T>(
  action: "signup" | "login" | "me" | "logout",
  init?: RequestInit,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/auth/${action}`, {
      ...init,
      credentials: "same-origin",
      cache: "no-store",
    });
  } catch (error) {
    throw new AuthApiError(
      error instanceof Error
        ? "Cannot reach the authentication service."
        : "Authentication request failed.",
      0,
    );
  }

  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const detail =
      typeof payload === "object" &&
      payload !== null &&
      "detail" in payload &&
      typeof payload.detail === "string"
        ? payload.detail
        : typeof payload === "object" &&
            payload !== null &&
            "detail" in payload &&
            Array.isArray(payload.detail)
          ? payload.detail
              .map((item) => {
                if (
                  typeof item !== "object" ||
                  item === null ||
                  !("msg" in item) ||
                  typeof item.msg !== "string"
                ) {
                  return "";
                }
                return item.msg.replace(/^Value error,\s*/, "");
              })
              .filter(Boolean)
              .join(" ")
          : `Authentication request failed with HTTP ${response.status}.`;
    throw new AuthApiError(detail, response.status);
  }
  return payload as T;
}
