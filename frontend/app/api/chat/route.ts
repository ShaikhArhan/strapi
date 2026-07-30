import { ollama } from "ai-sdk-ollama";
import { convertToModelMessages, streamText, type UIMessage } from "ai";
import { getAuthToken, getCurrentUser } from "@/lib/auth";
import {
  createConversation,
  createMessage,
  getConversation,
  StrapiError,
} from "@/lib/strapi";
import { getSystemPrompt, ModeType } from "@/lib/utils";
import { error } from "console";

const MODEL_ID = "gemma3:12b";
const TITLE_MAX_LENGTH = 60;

const SYSTEM_PROMPTS = {};

type ChatRequestBody = {
  messages?: UIMessage[];
  conversationId?: string;
  mode?: ModeType;
};

const getMessageText = (message: UIMessage | undefined) => {
  if (!message) return "";
  return message.parts
    .filter((part) => part.type === "text")
    .map((part) => ("text" in part ? part.text : ""))
    .join("")
    .trim();
};

export const POST = async (req: Request) => {
  const jwt = await getAuthToken();
  const user = await getCurrentUser();

  if (!jwt || !user) {
    return Response.json({ errr: "Unauthorized" }, { status: 401 });
  }

  let body: ChatRequestBody;

  try {
    body = (await req.json()) as ChatRequestBody;
  } catch (error) {
    return Response.json({ error: "Invalid json body" }, { status: 400 });
  }

  const mode: ModeType = getSystemPrompt(body.mode as ModeType);

  const messages = body.messages;

  if (messages?.length === 0) {
    return Response.json({ error: "messages is required." }, { status: 400 });
  }

  const lastMessage = messages[messages?.length - 1];

  if (lastMessage.role !== "user") {
    return Response.json(
      { error: "The last message must be from the user." },
      { status: 400 },
    );
  }

  const userText = getMessageText(lastMessage);

  let conversationDocumentId = body.conversationId;

  try {
    if (conversationDocumentId) {
      const existing = await getConversation(jwt, conversationDocumentId);

      if (!existing) {
        return Response.json(
          { error: "Conversation not found." },
          { status: 404 },
        );
      } else {
        const created = await createConversation(jwt, {
          title: "Untitled",
        });
        conversationDocumentId = created.documentId;
      }

      await createMessage(jwt, {
        content: userText,
        role: "user",
        conversationDocumentId,
      });
    }
  } catch (error) {
    return Response.json({ error: messages }, { status: 500 });
  }

  const result = streamText({
    model: ollama(MODEL_ID),
    system: mode,
    messages: await convertToModelMessages(messages),
  });

  result.consumeStream();

  const finalConversationDocumentId = conversationDocumentId;

  return result.toUIMessageStreamResponse({
    originalMessages: messages,
    headers: {
      "x-conversation-id": finalConversationDocumentId,
    },
    messageMetadata: ({ part }) => {
      if (part.type === "start") {
        return { conversationDocumentId: finalConversationDocumentId };
      }
    },
    onFinish: async ({ responseMessage }) => {
      const assistantText = getMessageText(responseMessage);

      if (!assistantText) return;
      try {
        await createMessage(jwt, {
          content: assistantText,
          role: "assistant",
          conversationDocumentId: finalConversationDocumentId!,
        });
      } catch (error) {
        console.log("[chat] Failed to persist assistant message:", error);
      }
    },
  });
};
