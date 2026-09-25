"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import type { ReactNode } from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import {
    Conversation,
    ConversationContent,
    ConversationEmptyState,
    ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import {
    Message,
    MessageContent,
    MessageResponse,
} from "@/components/ai-elements/message";
import {
    PromptInput,
    type PromptInputMessage,
    PromptInputSubmit,
    PromptInputTextarea,
} from "@/components/ai-elements/prompt-input";

export type WorkspaceChatmode = "chat" | "code";

type ChatMessageMetadata = {
    conversationId?: string;
}

type ConversationSummary = {
    documentId: string;
    title: string | null;
    updatedAt: string;
}

type WorkspaceAiChatProps = {
    title: string;
    badge: string;
    mode: WorkspaceChatmode;
    emptyState: {
        icon: ReactNode;
        title: string;
        description: string;
    }
    placeholder: string;
}

const WorkSpaceAiChat = ({
    title,
    badge,
    mode,
    emptyState,
    placeholder }: WorkspaceAiChatProps) => {
    const [input, setInput] = useState("");
    const [conversations, setConversations] = useState<ConversationSummary[]>([]);
    const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
    const [loadedConversationId, setLoadedConversationId] = useState<string | null>(null);
    const isLoadingHistory = selectedConversationId !== null && loadedConversationId !== selectedConversationId;

    const transport = useMemo(() =>
        new DefaultChatTransport({
            api: "/api/chat",
            prepareSendMessagesRequest: ({ messages }) => ({
                body: {
                    messages,
                    conversationId: selectedConversationId ?? undefined,
                    mode,
                },
            })
        }), [mode, selectedConversationId]);

    const refreshConversations = useCallback(async () => {
        const response = await fetch("/api/conversations", { cache: "no-store" });
        if (!response.ok) throw new Error("Could not load conversations.");
        const data = await response.json() as { conversations: ConversationSummary[] };
        setConversations(data.conversations);
        return data.conversations;
    }, []);

    const { messages, sendMessage, status, stop, setMessages } = useChat({
        transport,
        onFinish: async ({ message }) => {
            const meta = message.metadata as ChatMessageMetadata;
            if (meta?.conversationId) {
                setSelectedConversationId(meta.conversationId);
                try {
                    await refreshConversations();
                } catch {
                    toast.error("The reply was sent, but the conversation list could not be refreshed.");
                }
            }
        },
        onError: (error) => {
            toast.error(error.message);
        }
    });

    useEffect(() => {
        let active = true;
        fetch("/api/conversations", { cache: "no-store" })
            .then(async (response) => {
                if (!response.ok) throw new Error("Could not load conversations.");
                return response.json() as Promise<{ conversations: ConversationSummary[] }>;
            })
            .then(({ conversations: items }) => {
                if (!active) return;
                setConversations(items);
                if (items[0]) setSelectedConversationId(items[0].documentId);
            })
            .catch((error: Error) => toast.error(error.message));
        return () => { active = false; };
    }, []);

    useEffect(() => {
        if (!selectedConversationId) {
            setMessages([]);
            return;
        }

        let active = true;
        fetch(`/api/conversations/${encodeURIComponent(selectedConversationId)}`, { cache: "no-store" })
            .then(async (response) => {
                const data = await response.json();
                if (!response.ok) throw new Error(data?.error ?? "Could not load conversation.");
                return data as { conversation: { documentId: string; messages?: { documentId: string; role: "user" | "assistant"; content: string }[] } };
            })
            .then(({ conversation }) => {
                if (!active) return;
                setLoadedConversationId(conversation.documentId);
                setMessages((conversation.messages ?? []).map((item) => ({
                    id: item.documentId,
                    role: item.role,
                    parts: [{ type: "text", text: item.content }],
                    metadata: { conversationId: conversation.documentId },
                })) as UIMessage[]);
            })
            .catch((error: Error) => {
                if (!active) return;
                setLoadedConversationId(selectedConversationId);
                toast.error(error.message);
            });
        return () => { active = false; };
    }, [selectedConversationId, setMessages]);

    const handleSubmit = async (message: PromptInputMessage) => {
        const text = message.text?.trim();
        if (!text || isBusy) return;
        void sendMessage({ text });
        setInput("");
    }
    const handleConversationSelect = (documentId: string | null) => {
        setLoadedConversationId(null);
        setSelectedConversationId(documentId);
    };
    const isBusy = status === "streaming" || status === "submitted";

    return (
        <div className="mx-auto flex h-[calc(100dvh-7rem)] max-w-3x1 flex-col gap-3 md:h-[calc(100dvh-4rem)] md:gap-4">
            <header className="shrink-0">
                <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                    Workspace
                </p>
                <div className="mt-2 flex items-center justify-between gap-3">
                    <h1 className="font-heading text-3x1 font-semibold tracking-tight">
                        {title}
                    </h1>
                    <span className="text-xs text-muted-foreground">{badge}</span>
                </div>
                <div className="mt-3 flex gap-2">
                    <select
                        aria-label="Conversation history"
                        value={selectedConversationId ?? ""}
                        onChange={(event) => handleConversationSelect(event.currentTarget.value || null)}
                        className="min-w-0 flex-1 rounded-md border border-border bg-background px-3 py-2 text-sm"
                    >
                        <option value="">New conversation</option>
                        {conversations.map((conversation) => (
                            <option key={conversation.documentId} value={conversation.documentId}>
                                {conversation.title || "Untitled conversation"}
                            </option>
                        ))}
                    </select>
                    <button
                        type="button"
                        className="rounded-md border border-border px-3 text-sm"
                        onClick={() => handleConversationSelect(null)}
                    >New chat</button>
                </div>
            </header>
            <Conversation className="min-h-0 flex-1 rounded-1g border border-border/60 bg-card/30">
                <ConversationContent>
                    {isLoadingHistory ? (
                        <p className="p-4 text-sm text-muted-foreground">Loading conversation…</p>
                    ) : messages.length === 0 ? (
                        <ConversationEmptyState
                            icon={emptyState.icon}
                            title={emptyState.title}
                            description={emptyState.description}
                        />
                    ) : (
                        messages.map((message) => (
                            <Message from={message.role} key={message.id}>
                                <MessageContent>
                                    {message.parts.map((part, i) => {
                                        if (part.type === "text") {
                                            return (
                                                <MessageResponse key={`${message.id}- ${i} `}>
                                                    {part.text}
                                                </MessageResponse>
                                            );
                                        }
                                        return null;
                                    })}
                                </MessageContent>
                            </Message>
                        ))
                    )}
                </ConversationContent>
                <ConversationScrollButton />
            </Conversation>
            <PromptInput
                onSubmit={handleSubmit}
                className="relative shrink-0 rounded-2x1"
            >
                <PromptInputTextarea
                    value={input}
                    onChange={(e) => setInput(e.currentTarget.value)}
                    placeholder={placeholder}
                    className="pr-12"
                />
                <PromptInputSubmit
                    status={status}
                    onStop={stop}
                    disabled={!isBusy && !input.trim()}
                    className="absolute right-2 bottom-2"
                />
            </PromptInput>
        </div>
    )
}

export default WorkSpaceAiChat
