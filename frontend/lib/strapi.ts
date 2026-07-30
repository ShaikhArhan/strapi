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

// ------------conversation------------

type One<T> = {
  data: T;
};

type Many<T> = {
  data: T[];
};

export type ChatRole = "user" | "assistant";

export type StrapiMessage = {
  id: number;
  documentId: string;
  content: string;
  role: ChatRole;
  createdAt: string;
  updatedAt: string;
};

export type StrapiConversation = {
  id: number;
  documentId: string;
  title: string | null;
  createdId: string;
  updatedId: string;
};

const strapiCreate = async <T>(
  jwt: string,
  path: string,
  fields: Record<string, unknown>,
) => {
  const res = await strapiFetch<One<T>>(
    path,
    {
      method: "POST",
      body: JSON.stringify({ data: fields }),
    },
    jwt,
  );

  return res.data;
};

export const strapiList = async <T>(
  jwt: string,
  path: string,
  pageSize: string,
): Promise<T[]> => {
  const q = new URLSearchParams({
    sort: "createAt:desc",
    "pagination[pageSize]": pageSize,
  });
  const res = await strapiFetch<Many<T>>(`${path}?${q}`, {}, jwt);
  return res.data;
};

export const createConversation = async (
  jwt: string,
  params: { title: string },
): Promise<StrapiConversation> => {
  return strapiCreate(jwt, "/api/conversation", { title: params.title });
};

export const getConversation = async (jwt: string, documentId: string) => {
  try {
    const res = strapiFetch<One<StrapiConversation>>(
      `/api/conversation/${encodeURIComponent(documentId)}`,
      {},
      jwt,
    );

    return res.data;
  } catch (error) {
    throw error;
  }
};

export const createMessage = async (
  jwt: string,
  params: { content: string; role: ChatRole; conversationDocumentId: string },
): Promise<StrapiMessage> => {
  return strapiCreate(jwt, "/api/messages", {
    content: params.content,
    role: params.role,
    conversation: params.conversationDocumentId,
  });
};

export const getMessage = async () => {};
