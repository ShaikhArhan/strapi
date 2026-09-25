const STRAPI_URL = (process.env.STRAPI_URL ?? "http://localhost:1337").replace(/\/$/, "");
export const AUTH_COOKIE_NAME = "strapi_jwt";

export type StrapiUser = {
  id: number;
  documentId: string;
  username: string;
  email: string;
};

export type StrapiAuthResponse = { jwt: string; user: StrapiUser };

export class StrapiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "StrapiError";
    this.status = status;
  }
}

const strapiFetch = async <T>(path: string, init: RequestInit = {}, jwt?: string): Promise<T> => {
  const headers = new Headers(init.headers);
  if (!headers.has("Content-Type") && init.body) headers.set("Content-Type", "application/json");
  if (jwt) headers.set("Authorization", `Bearer ${jwt}`);

  const response = await fetch(`${STRAPI_URL}${path}`, { ...init, headers, cache: "no-store" });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const message = typeof data?.error?.message === "string"
      ? data.error.message
      : typeof data?.message === "string"
        ? data.message
        : response.statusText || "Strapi request failed";
    throw new StrapiError(message, response.status);
  }
  return data as T;
};

export const registerWithStrapi = (username: string, email: string, password: string) =>
  strapiFetch<StrapiAuthResponse>("/api/auth/local/register", {
    method: "POST", body: JSON.stringify({ username, email, password }),
  });

export const loginWithStrapi = (identifier: string, password: string) =>
  strapiFetch<StrapiAuthResponse>("/api/auth/local", {
    method: "POST", body: JSON.stringify({ identifier, password }),
  });

export const fetchCurrentUser = (jwt: string) => strapiFetch<StrapiUser>("/api/users/me", {}, jwt);

type One<T> = { data: T };
type Many<T> = { data: T[] };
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
  createdAt: string;
  updatedAt: string;
  messages?: StrapiMessage[];
};

const create = async <T>(jwt: string, path: string, fields: Record<string, unknown>): Promise<T> => {
  const result = await strapiFetch<One<T>>(path, {
    method: "POST", body: JSON.stringify({ data: fields }),
  }, jwt);
  return result.data;
};

export const createConversation = (jwt: string, title: string) =>
  create<StrapiConversation>(jwt, "/api/conversations", {
    title,
  });

const conversationQuery = (userId: number, documentId?: string, pageSize = "100", includeMessages = false) => {
  const query = new URLSearchParams();
  query.set("filters[users_permissions_user][id][$eq]", String(userId));
  if (documentId) query.set("filters[documentId][$eq]", documentId);
  query.set("sort", "updatedAt:desc");
  query.set("pagination[pageSize]", pageSize);
  if (includeMessages) {
    query.set("populate[messages][sort][0]", "createdAt:asc");
    query.set("populate[messages][pagination][pageSize]", "500");
  }
  return query;
};

export const listConversations = async (jwt: string, userId: number): Promise<StrapiConversation[]> => {
  const result = await strapiFetch<Many<StrapiConversation>>(
    `/api/conversations?${conversationQuery(userId).toString()}`, {}, jwt,
  );
  return result.data;
};

export const getConversation = async (
  jwt: string, documentId: string, userId: number, includeMessages = false,
) => {
  const query = conversationQuery(userId, documentId, "1", includeMessages);
  const result = await strapiFetch<Many<StrapiConversation>>(
    `/api/conversations?${query.toString()}`, {}, jwt,
  );
  return result.data[0] ?? null;
};

export const createMessage = (jwt: string, params: {
  content: string; role: ChatRole; conversationDocumentId: string;
}) => create<StrapiMessage>(jwt, "/api/messages", {
  content: params.content,
  role: params.role,
  conversation: { connect: [params.conversationDocumentId] },
});

export const deleteConversation = async (jwt: string, documentId: string) => {
  const response = await fetch(`${STRAPI_URL}/api/conversations/${encodeURIComponent(documentId)}`, {
    method: "DELETE", headers: { Authorization: `Bearer ${jwt}` }, cache: "no-store",
  });
  if (!response.ok) throw new StrapiError("Could not remove incomplete conversation", response.status);
};
