import { getAuthToken, getCurrentUser } from "@/lib/auth";
import { listConversations } from "@/lib/strapi";

export const GET = async () => {
  const [jwt, user] = await Promise.all([getAuthToken(), getCurrentUser()]);
  if (!jwt || !user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const conversations = await listConversations(jwt, user.id);
    return Response.json({ conversations: conversations.map(({ documentId, title, updatedAt }) => ({
      documentId, title, updatedAt,
    })) });
  } catch (cause) {
    console.error("[conversations] Failed to load conversations:", cause);
    return Response.json({ error: "Could not load conversations." }, { status: 502 });
  }
};
