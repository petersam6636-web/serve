import type { Member } from "@/types";

export type ChatTheme = "light" | "dark";
export type ChatView = "conversation" | "settings";
export type ChatKind = "member" | "group" | "support";

export interface ChatUser {
  id: string;
  name: string;
  avatarUrl?: string | null;
}

export interface ChatListItem {
  id: string;
  title: string;
  subtitle?: string | null;
  avatarUrl?: string | null;
  kind: ChatKind;
  lastMessageAt?: string | null;
  preview?: string | null;
  unreadCount?: number;
  isOnline?: boolean;
  membersCount?: number;
}

export interface ChatMessageItem {
  id: string;
  sender_id: string;
  content: string | null;
  attachments: ChatAttachment[];
  created_at: string;
  message_type?: string | null;
  delivery_status?: string | null;
  sender_name?: string | null;
}

export interface ChatAttachment {
  path: string;
  name: string;
  content_type: string;
  size: number;
  url?: string;
}

export interface ChatPreferences {
  desktopNotifications: boolean;
  soundNotifications: boolean;
  readReceipts: boolean;
  showOnlineStatus: boolean;
}

export interface HomePageProps {
  authenticatedUserId: string;
  currentUser: ChatUser;
  members: Member[];
  membersError: string | null;
  initialTheme: ChatTheme;
}

