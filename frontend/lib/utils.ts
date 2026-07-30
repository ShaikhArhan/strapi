import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { buildPrompt, Gemma3_prompt_data, Gemma3Prompt } from "./prompt";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const {
  BASE_PROMPT,
  CHAT_PROMPT,
  CODE_PROMPT,
  IMAGE_PROMPT,
  VIDEO_PROMPT,
  DOCUMENT_PROMPT,
  FILE_PROMPT,
  WEB_PROMPT,
  REASONING_PROMPT,
  ANALYSIS_PROMPT,
  WRITING_PROMPT,
  MATH_PROMPT,
} = Gemma3_prompt_data;

const ChatAnalysis = buildPrompt(
  BASE_PROMPT,
  CHAT_PROMPT,
  WRITING_PROMPT,
  MATH_PROMPT,
);

const CodeAnalysis = buildPrompt(
  BASE_PROMPT,
  CHAT_PROMPT,
  CODE_PROMPT,
  WEB_PROMPT,
  REASONING_PROMPT,
  WRITING_PROMPT,
);

const ImageAnalysis = buildPrompt(
  BASE_PROMPT,
  CHAT_PROMPT,
  IMAGE_PROMPT,
  REASONING_PROMPT,
  WRITING_PROMPT,
);

const VideoAnalysis = buildPrompt(
  BASE_PROMPT,
  CHAT_PROMPT,
  VIDEO_PROMPT,
  REASONING_PROMPT,
  WRITING_PROMPT,
);
const DocumentAnalysis = buildPrompt(
  BASE_PROMPT,
  CHAT_PROMPT,
  DOCUMENT_PROMPT,
  ANALYSIS_PROMPT,
  WRITING_PROMPT,
);
const FileAnalysis = buildPrompt(
  BASE_PROMPT,
  CHAT_PROMPT,
  FILE_PROMPT,
  ANALYSIS_PROMPT,
  WRITING_PROMPT,
);

export type ModeType = "CHAT" | "CODE" | "IMAGE" | "VIDEO" | "DOCUMENT" | "FILE";

export function getSystemPrompt(type: ModeType): string {
  switch (type) {
    case "CHAT":
      return ChatAnalysis;

    case "CODE":
      return CodeAnalysis;

    case "IMAGE":
      return ImageAnalysis;

    case "VIDEO":
      return VideoAnalysis;

    case "DOCUMENT":
      return DocumentAnalysis;

    case "FILE":
      return FileAnalysis;

    default:
      return ChatAnalysis;
  }
}
