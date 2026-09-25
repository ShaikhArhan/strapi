import { ollama } from "ai-sdk-ollama";
import { convertToModelMessages, streamText, type UIMessage } from "ai";
import { getAuthToken, getCurrentUser } from "@/lib/auth";
import { createConversation, createMessage, deleteConversation, getConversation, StrapiError } from "@/lib/strapi";
import { getSystemPrompt, type ModeType } from "@/lib/utils";

const MODEL_ID = process.env.OLLAMA_MODEL ?? "gemma3:12b";
const TITLE_MAX_LENGTH = 60;
const MODES = new Set<ModeType>(["CHAT", "CODE", "IMAGE", "VIDEO", "DOCUMENT", "FILE"]);

type ChatRequestBody = { messages?: UIMessage[]; conversationId?: string; mode?: string };

const getMessageText = (message: UIMessage | undefined) => message?.parts
  .filter((part) => part.type === "text")
  .map((part) => ("text" in part ? part.text : ""))
  .join("")
  .trim() ?? "";

export const POST = async (req: Request) => {
  const [jwt, user] = await Promise.all([getAuthToken(), getCurrentUser()]);
  if (!jwt || !user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  let body: ChatRequestBody;
  try {
    body = await req.json() as ChatRequestBody;
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!Array.isArray(body.messages) || body.messages.length === 0) {
    return Response.json({ error: "messages is required." }, { status: 400 });
  }
  const normalizedMode = body.mode?.toUpperCase() ?? "CHAT";
  if (!MODES.has(normalizedMode as ModeType)) {
    return Response.json({ error: "Invalid chat mode." }, { status: 400 });
  }

  const messages = body.messages;
  const lastMessage = messages[messages.length - 1];
  if (lastMessage.role !== "user") {
    return Response.json({ error: "The last message must be from the user." }, { status: 400 });
  }
  const userText = getMessageText(lastMessage);
  if (!userText) return Response.json({ error: "The user message cannot be empty." }, { status: 400 });

  let conversationId = body.conversationId;
  let createdConversation = false;
  let persistenceStep = "conversation";
  try {
    if (conversationId) {
      persistenceStep = "conversation ownership check";
      const ownedConversation = await getConversation(jwt, conversationId, user.id);
      if (!ownedConversation) return Response.json({ error: "Conversation not found." }, { status: 404 });
    } else {
      const created = await createConversation(jwt, userText.slice(0, TITLE_MAX_LENGTH) || "Untitled");
      conversationId = created.documentId;
      createdConversation = true;
    }

    persistenceStep = "user message";
    await createMessage(jwt, {
      content: userText,
      role: "user",
      conversationDocumentId: conversationId,
    });
  } catch (cause) {
    if (createdConversation && conversationId) {
      try { await deleteConversation(jwt, conversationId); } catch (cleanupError) {
        console.error("[chat] Could not clean up incomplete conversation:", cleanupError);
      }
    }
    console.error(`[chat] Failed during ${persistenceStep}:`, cause);
    const detail = cause instanceof StrapiError ? cause.message : "Please check the server logs.";
    const status = cause instanceof StrapiError ? cause.status : 500;
    return Response.json({ error: `Could not save your ${persistenceStep}: ${detail}` }, { status });
  }

  const result = streamText({
    model: ollama(MODEL_ID),
    system: getSystemPrompt(normalizedMode as ModeType),
    messages: await convertToModelMessages(messages),
  });
  result.consumeStream();

  const savedConversationId = conversationId;
  return result.toUIMessageStreamResponse({
    originalMessages: messages,
    headers: { "x-conversation-id": savedConversationId },
    messageMetadata: ({ part }) => part.type === "start" ? { conversationId: savedConversationId } : undefined,
    onFinish: async ({ responseMessage }) => {
      const assistantText = getMessageText(responseMessage);
      if (!assistantText) return;
      try {
        await createMessage(jwt, {
          content: assistantText,
          role: "assistant",
          conversationDocumentId: savedConversationId,
        });
      } catch (cause) {
        console.error("[chat] Assistant response was not saved:", cause);
        throw new Error("The reply was generated but could not be saved. Please reload before continuing.");
      }
    },
  });
};
