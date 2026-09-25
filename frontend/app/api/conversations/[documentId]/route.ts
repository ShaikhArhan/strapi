import { getAuthToken, getCurrentUser } from "@/lib/auth";
import { getConversation } from "@/lib/strapi";

export const GET = async (_request: Request, { params }: { params: Promise<{ documentId: string }> }) => {
  const [jwt, user, { documentId }] = await Promise.all([
    getAuthToken(), getCurrentUser(), params,
  ]);
  if (!jwt || !user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const conversation = await getConversation(jwt, documentId, user.id, true);
    if (!conversation) return Response.json({ error: "Conversation not found." }, { status: 404 });
    return Response.json({ conversation });
  } catch (cause) {
    console.error("[conversations] Failed to load conversation:", cause);
    return Response.json({ error: "Could not load conversation." }, { status: 502 });
  }
};
