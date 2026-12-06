import { supabase } from "@/lib/supabase";
import type {
  GetConversationResponse,
  Json,
  MessageAttachment,
  Message,
} from "@/types";
import type { ChatInputPayload } from "@/components/ChatInput";
import { TABLES } from "@/tableNames";

const ATTACHMENTS_BUCKET = "attachments";
const SIGNED_URL_TTL_SECONDS = 60 * 60;

interface SignedMessageAttachment extends MessageAttachment {
  url?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function formatSupabaseError(error: unknown): string {
  if (!isRecord(error)) {
    return error instanceof Error ? error.message : String(error);
  }

  const message =
    typeof error.message === "string" ? error.message : "Unknown Supabase error";
  const code = typeof error.code === "string" ? ` (${error.code})` : "";
  const details =
    typeof error.details === "string" ? ` Details: ${error.details}` : "";
  const hint = typeof error.hint === "string" ? ` Hint: ${error.hint}` : "";

  return `${message}${code}${details}${hint}`;
}

function parseMessage(value: unknown): Message {
  if (!isRecord(value)) {
    throw new Error("The conversation RPC returned invalid message data.");
  }

  const id = value.id;
  const conversationId = value.conversation_id;
  const senderId = value.sender_id;
  const contentValue = value.content;
  const attachments = value.attachments;
  const isRead = value.is_read;
  const createdAt = value.created_at;
  const updatedAt = value.updated_at;
  let content: string | null;

  if (typeof contentValue === "string") {
    content = contentValue;
  } else if (contentValue === null) {
    content = null;
  } else {
    throw new Error("The conversation RPC returned invalid message data.");
  }

  if (
    typeof id !== "string" ||
    typeof conversationId !== "string" ||
    typeof senderId !== "string" ||
    !Array.isArray(attachments) ||
    typeof isRead !== "boolean" ||
    typeof createdAt !== "string"
  ) {
    throw new Error("The conversation RPC returned invalid message data.");
  }

  return {
    id,
    conversation_id: conversationId,
    sender_id: senderId,
    content,
    attachments: attachments.map(parseAttachment),
    is_read: isRead,
    created_at: createdAt,
    ...(typeof updatedAt === "string" ? { updated_at: updatedAt } : {}),
  };
}

function parseConversation(value: unknown): GetConversationResponse {
  if (
    !isRecord(value) ||
    typeof value.conversation_id !== "string" ||
    !Array.isArray(value.messages)
  ) {
    throw new Error("The conversation RPC returned an invalid response.");
  }

  return {
    conversation_id: value.conversation_id,
    messages: value.messages.map(parseMessage),
  };
}

function parseAttachment(value: unknown): SignedMessageAttachment {
  if (
    !isRecord(value) ||
    typeof value.path !== "string" ||
    typeof value.name !== "string" ||
    typeof value.content_type !== "string" ||
    typeof value.size !== "number"
  ) {
    throw new Error("A message contains invalid attachment data.");
  }

  return {
    path: value.path,
    name: value.name,
    content_type: value.content_type,
    size: value.size,
    ...(typeof value.url === "string" ? { url: value.url } : {}),
  };
}

async function signAttachments(
  attachments: unknown[]
): Promise<SignedMessageAttachment[]> {
  return Promise.all(
    attachments.map(async (value) => {
      const attachment = parseAttachment(value);
      const { data, error } = await supabase.storage
        .from(ATTACHMENTS_BUCKET)
        .createSignedUrl(attachment.path, SIGNED_URL_TTL_SECONDS);

      if (error) {
        console.error("Could not create an attachment URL:", error);
        throw new Error(`Could not load attachment "${attachment.name}".`);
      }

      return { ...attachment, url: data.signedUrl };
    })
  );
}

export async function getConversation(
  userId: string,
  otherUserId: string
): Promise<GetConversationResponse> {
  if (!userId || !otherUserId) {
    throw new Error("Both user IDs are required.");
  }

  if (userId === otherUserId) {
    throw new Error("You cannot chat with yourself.");
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) throw new Error(authError.message);
  if (!user || user.id !== userId) {
    throw new Error("Your session is no longer valid. Please sign in again.");
  }

  const { data, error } = await supabase.rpc("getConversation", {
    p_user_id: userId,
    p_other_user_id: otherUserId,
  });

  if (error) {
    console.error("Get conversation error:", error);
    throw new Error(formatSupabaseError(error));
  }

  if (!data) {
    throw new Error("No conversation data returned.");
  }

  const response = parseConversation(data);
  const messages = await Promise.all(
    response.messages.map(async (message) => ({
      ...message,
      attachments: await signAttachments(message.attachments),
    }))
  );

  return { ...response, messages };
}

export interface UnreadConversationSummary {
  unreadCount: number;
  lastMessageAt: string;
  preview: string;
}

export async function getUnreadConversationSummaries(
  userId: string
): Promise<Record<string, UnreadConversationSummary>> {
  const { data, error } = await supabase
    .from(TABLES.CONVERSATIONS)
    .select("sender_id, content, attachments, created_at")
    .eq("is_read", false)
    .neq("sender_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Could not load unread messages:", error);
    throw new Error(formatSupabaseError(error));
  }

  const summaries: Record<string, UnreadConversationSummary> = {};

  for (const message of data ?? []) {
    if (!message.sender_id) continue;

    const existing = summaries[message.sender_id];
    const attachments = Array.isArray(message.attachments)
      ? message.attachments
      : [];
    const preview =
      message.content?.trim() ||
      (attachments.length > 0 ? "Photo or attachment" : "New message");

    if (existing) {
      existing.unreadCount += 1;
      continue;
    }

    summaries[message.sender_id] = {
      unreadCount: 1,
      lastMessageAt: message.created_at,
      preview,
    };
  }

  return summaries;
}

export async function markConversationMessagesRead(
  conversationId: string,
  userId: string
): Promise<void> {
  const { error } = await supabase
    .from(TABLES.CONVERSATIONS)
    .update({ is_read: true })
    .eq("conversation_id", conversationId)
    .neq("sender_id", userId)
    .eq("is_read", false);

  if (error) {
    console.error("Could not mark conversation messages as read:", error);
    throw new Error(formatSupabaseError(error));
  }
}

export async function sendConversationMessage(
  conversationId: string,
  senderId: string,
  payload: ChatInputPayload
): Promise<Message> {
  if (!conversationId || !senderId) {
    throw new Error("A conversation and sender are required.");
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) throw new Error(authError.message);
  if (!user || user.id !== senderId) {
    throw new Error("Your session is no longer valid. Please sign in again.");
  }

  const uploadedPaths: string[] = [];
  let messageWasInserted = false;

  try {
    const storedAttachments: Json[] = [];

    for (const file of payload.attachments) {
      const safeName = file.name.replace(/[\\/\u0000-\u001f]/g, "_");
      const path = `${senderId}/${conversationId}/${crypto.randomUUID()}-${safeName}`;
      const { error } = await supabase.storage
        .from(ATTACHMENTS_BUCKET)
        .upload(path, file, {
          cacheControl: "3600",
          contentType: file.type || "application/octet-stream",
          upsert: false,
        });

      if (error) {
        console.error("Attachment upload failed:", error);
        throw new Error(
          `Could not upload "${file.name}": ${formatSupabaseError(error)}`
        );
      }

      uploadedPaths.push(path);
      storedAttachments.push({
        path,
        name: file.name,
        content_type: file.type || "application/octet-stream",
        size: file.size,
      });
    }

    const attachments = await signAttachments(storedAttachments);
    const { data, error } = await supabase
      .from(TABLES.CONVERSATIONS)
      .insert({
        conversation_id: conversationId,
        sender_id: senderId,
        content: payload.content || null,
        attachments: storedAttachments,
        is_read: false,
      })
      .select()
      .single();

    if (error) {
      console.error("Message insert failed:", error);
      throw new Error(formatSupabaseError(error));
    }

    messageWasInserted = true;
    const message = parseMessage(data);
    return { ...message, attachments };
  } catch (error) {
    if (!messageWasInserted && uploadedPaths.length > 0) {
      const { error: cleanupError } = await supabase.storage
        .from(ATTACHMENTS_BUCKET)
        .remove(uploadedPaths);

      if (cleanupError) {
        console.error("Could not clean up uploaded attachments:", cleanupError);
      }
    }

    throw error;
  }
}

export async function hydrateRealtimeMessage(value: unknown): Promise<Message> {
  const message = parseMessage(value);

  return {
    ...message,
    attachments: await signAttachments(message.attachments),
  };
}

export function getMessageAttachments(
  message: Message
): SignedMessageAttachment[] {
  return message.attachments.map(parseAttachment);
}
