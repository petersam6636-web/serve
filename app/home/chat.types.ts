import type {
  ConversationGroup,
  Member,
  MessageAttachment,
} from "@/types";

export type ChatTheme = "light" | "dark";
export type ChatView = "conversation" | "settings" | "update" | "create-group";
export type ChatKind = "member" | "group" | "support";

export interface ChatUser {
  id: string;
  name: string;
  email?: string | null;
  avatarUrl?: string | null;
  avatarPath?: string | null;
}

export interface ChatListItem {
  id: string;
  title: string;
  subtitle?: string | null;
  phoneNumber?: string | null;
  avatarUrl?: string | null;
  kind: ChatKind;
  lastMessageAt?: string | null;
  preview?: string | null;
  unreadCount?: number;
  isOnline?: boolean;
  lastSeenAt?: string | null;
  membersCount?: number;
  onlineMembersCount?: number;
  createdBy?: string;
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

export interface ChatAttachment extends MessageAttachment {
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
  groups: ConversationGroup[];
  membersError: string | null;
  initialTheme: ChatTheme;
  initialView?: ChatView;
}

