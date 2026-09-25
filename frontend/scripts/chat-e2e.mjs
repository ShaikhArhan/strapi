import assert from "node:assert/strict";

const baseUrl = (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");

const required = (name) => {
  const value = process.env[name];
  assert.ok(value, `Set ${name} to run the authenticated chat E2E check.`);
  return value;
};

async function login(identifier, password) {
  const response = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ identifier, password }),
  });
  const body = await response.json().catch(() => null);
  assert.equal(response.status, 200, `Login failed (${response.status}): ${body?.error ?? "unknown error"}`);

  const cookieHeaders = response.headers.getSetCookie?.() ?? [response.headers.get("set-cookie") ?? ""];
  const sessionCookie = cookieHeaders
    .map((header) => header.split(";")[0])
    .find((cookie) => cookie.startsWith("strapi_jwt="));
  assert.ok(sessionCookie, "Login response did not set the strapi_jwt cookie.");
  return sessionCookie;
}

async function request(cookie, path, init = {}) {
  return fetch(`${baseUrl}${path}`, {
    ...init,
    headers: { cookie, ...init.headers },
  });
}

const ownerCookie = await login(
  required("CHAT_E2E_USER"),
  required("CHAT_E2E_PASSWORD"),
);
const otherUserCookie = await login(
  required("CHAT_E2E_OTHER_USER"),
  required("CHAT_E2E_OTHER_PASSWORD"),
);

const chatResponse = await request(ownerCookie, "/api/chat", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    mode: "chat",
    messages: [{
      id: `chat-e2e-${Date.now()}`,
      role: "user",
      parts: [{ type: "text", text: "Reply with the single word ready." }],
    }],
  }),
});
assert.equal(chatResponse.status, 200, `Chat request failed (${chatResponse.status}).`);
const conversationId = chatResponse.headers.get("x-conversation-id");
assert.ok(conversationId, "Chat response did not return a conversation ID.");
await chatResponse.arrayBuffer();

const historyResponse = await request(ownerCookie, `/api/conversations/${encodeURIComponent(conversationId)}`);
assert.equal(historyResponse.status, 200, "The owner could not reload the conversation history.");
const { conversation } = await historyResponse.json();
const roles = (conversation.messages ?? []).map((message) => message.role);
assert.ok(roles.includes("user"), "Saved history does not contain the user message.");
assert.ok(roles.includes("assistant"), "Saved history does not contain the assistant reply.");

const foreignHistoryResponse = await request(
  otherUserCookie,
  `/api/conversations/${encodeURIComponent(conversationId)}`,
);
assert.equal(foreignHistoryResponse.status, 404, "Another user could read the conversation.");

const foreignListResponse = await request(otherUserCookie, "/api/conversations");
assert.equal(foreignListResponse.status, 200, "Could not load the second user's conversation list.");
const { conversations } = await foreignListResponse.json();
assert.ok(
  !conversations.some((item) => item.documentId === conversationId),
  "Another user's conversation appeared in the conversation list.",
);

console.log("Chat E2E passed: creation, user and assistant persistence, history loading, and ownership isolation.");
