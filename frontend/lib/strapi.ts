const DEFAULT_STRAPI_URL = "http://localhost:1337";
export const AUTH_COOKIE_NAME = "strapi_jwt";

export type StrapiUser = {
  id: number;
  unsername: string;
  email: string;
};

export type StrapiAuthResponse = {
  jwt: string;
  user: StrapiUser;
};

export class StrapiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "StrapiError";
    this.status = status;
  }
}

const strapiFetch = async <T>(
  path: string,
  init: RequestInit = {},
  jwt?: string,
) => {
  const headers = new Headers(init.headers);

  if (!headers.has("Content-Type") && init.body) {
    headers.set("Content-Type", "application/json");
  }

  if (jwt) {
    headers.set("Authorization", `Bearer ${jwt}`);
  }

  const response = await fetch(`${DEFAULT_STRAPI_URL}${path}`, {
    ...init,
    headers,
    cache: "no-store",
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new StrapiError("Strapi request failed", response.status);
  }

  return data as T;
};

export const registerWithStrapi = (
  username: string,
  email: string,
  password: string,
) => {
  return strapiFetch<StrapiAuthResponse>("/api/auth/local/register", {
    method: "POST",
    body: JSON.stringify({ username, email, password }),
  });
};

export const loginWithStrapi = (identifier: string, password: string) => {
  return strapiFetch<StrapiAuthResponse>("/api/auth/local", {
    method: "POST",
    body: JSON.stringify({ identifier, password }),
  });
};

export const fetchCurrentUser = (jwt: string) => {
  return strapiFetch("/api/users/me", {}, jwt);
};
