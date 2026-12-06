"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  ArrowLeft,
  MessageCircle,
  Users,
  Headphones,
  Sun,
  Moon,
  Bell,
  Volume2,
  Eye,
  CircleDot,
  ShieldCheck,
  Check,
  CheckCheck,
  Lock,
  LogOut,
  Copy,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import ChatInput, { type ChatInputPayload } from "@/components/ChatInput";

import type {
  ChatListItem,
  ChatMessageItem,
  ChatPreferences,
  ChatTheme,
  ChatUser,
  ChatView,
} from "./chat.types";

interface RightPanelProps {
  currentUser: ChatUser;

  chat: ChatListItem | null;

  messages: ChatMessageItem[];

  view: ChatView;

  theme: ChatTheme;

  preferences: ChatPreferences;

  isLoadingMessages?: boolean;

  messagesError?: string | null;

  isConversationReady?: boolean;

  onBack: () => void;

  onSendMessage?: (
    recipientUserId: string,
    payload: ChatInputPayload
  ) => Promise<void> | void;

  onThemeChange: (theme: ChatTheme) => void;

  onPreferencesChange: (
    preferences: ChatPreferences
  ) => void;

  onSignOut: () => void;

  isSigningOut: boolean;

  signOutError: string | null;
}

type PreferenceKey = keyof ChatPreferences;

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function formatMessageTime(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleTimeString("en-GH", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function Avatar({
  name,
  url,
  size = "normal",
}: {
  name: string;
  url?: string | null;
  size?: "normal" | "large";
}) {
  return (
    <div
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-emerald-100 font-bold text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200 ${
        size === "large"
          ? "h-16 w-16 text-lg"
          : "h-11 w-11 text-sm"
      }`}
      style={
        url
          ? {
              backgroundImage: `url("${url}")`,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }
          : undefined
      }
    >
      {!url && getInitials(name)}
    </div>
  );
}

function PreferenceRow({
  icon: Icon,
  title,
  description,
  checked,
  onToggle,
  isDark,
}: {
  icon: typeof Bell;
  title: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
  isDark: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-4">
      <div className="flex min-w-0 items-center gap-3">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
            isDark
              ? "bg-[#201A35] text-emerald-300"
              : "bg-emerald-50 text-emerald-600"
          }`}
        >
          <Icon size={19} />
        </div>

        <div className="min-w-0">
          <p className="text-sm font-semibold">
            {title}
          </p>

          <p
            className={`mt-1 text-xs leading-5 ${
              isDark
                ? "text-emerald-100/50"
                : "text-slate-500"
            }`}
          >
            {description}
          </p>
        </div>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={title}
        onClick={onToggle}
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${
          checked
            ? "bg-emerald-600"
            : isDark
              ? "bg-[#302844]"
              : "bg-slate-300"
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition ${
            checked ? "left-[22px]" : "left-0.5"
          }`}
        />
      </button>
    </div>
  );
}

export default function RightPanel({
  currentUser,
  chat,
  messages,
  view,
  theme,
  preferences,
  isLoadingMessages = false,
  messagesError,
  isConversationReady = false,
  onBack,
  onSendMessage,
  onThemeChange,
  onPreferencesChange,
  onSignOut,
  isSigningOut,
  signOutError,
}: RightPanelProps) {
  const isDark = theme === "dark";

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [isSending, setIsSending] = useState(false);

  const [sendError, setSendError] = useState<string | null>(
    null
  );
  const [inviteUrl, setInviteUrl] = useState("");
  const [copyMessage, setCopyMessage] = useState("");

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages.length, view]);

  useEffect(() => {
    setInviteUrl(
      `${window.location.origin}/link?id=${encodeURIComponent(currentUser.id)}`
    );
  }, [currentUser.id]);

  useEffect(() => {
    setSendError(null);
  }, [chat?.id]);

  const updatePreference = (key: PreferenceKey) => {
    onPreferencesChange({
      ...preferences,
      [key]: !preferences[key],
    });
  };

  const changeTheme = (nextTheme: ChatTheme) => {
    onThemeChange(nextTheme);
  };

  const copyInviteUrl = async () => {
    if (!inviteUrl) return;

    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopyMessage("Invite link copied.");
    } catch (error) {
      console.error("Failed to copy the invite link:", error);
      setCopyMessage("Could not copy the link. Select and copy it below.");
    }
  };

  const panelBackground = isDark
    ? "bg-[#090714] text-white"
    : "bg-[#F8F7FC] text-slate-900";

  const subtleText = isDark
    ? "text-emerald-100/50"
    : "text-slate-500";

  // ==========================================
  // SETTINGS VIEW
  // ==========================================

  if (view === "settings") {
    return (
      <section
        className={`flex h-full min-w-0 flex-1 flex-col overflow-hidden ${panelBackground}`}
      >
        {/* SETTINGS HEADER */}

        <header
          className={`flex h-[76px] shrink-0 items-center gap-3 border-b px-5 md:px-8 ${
            isDark
              ? "border-[#302844] bg-[#151225]"
              : "border-slate-200 bg-white"
          }`}
        >
          <button
            type="button"
            onClick={onBack}
            aria-label="Go back"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-emerald-600 transition hover:bg-emerald-50 md:hidden"
          >
            <ArrowLeft size={21} />
          </button>

          <div>
            <h2 className="text-base font-bold">
              Settings
            </h2>

            <p className={`text-xs ${subtleText}`}>
              Manage your chat experience
            </p>
          </div>
        </header>

        {/* SETTINGS CONTENT */}

        <div className="min-h-0 flex-1 overflow-y-auto p-5 md:p-8">
          <div className="mx-auto max-w-3xl space-y-7">
            {/* PROFILE */}

            <section>
              <h3 className="mb-4 text-sm font-bold">
                Your account
              </h3>

              <div
                className={`flex items-center gap-4 rounded-2xl border p-5 ${
                  isDark
                    ? "border-[#302844] bg-[#151225]"
                    : "border-slate-200 bg-white"
                }`}
              >
                <Avatar
                  name={currentUser.name}
                  url={currentUser.avatarUrl}
                  size="large"
                />

                <div className="min-w-0 flex-1">
                  <h4 className="truncate font-bold">
                    {currentUser.name}
                  </h4>

                  <p className={`mt-1 text-xs ${subtleText}`}>
                    ServeNext account
                  </p>
                </div>

                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-[#201A35]">
                  <ShieldCheck size={19} />
                </div>
              </div>
            </section>

            {/* MEMBER LINK */}

            <section>
              <h3 className="mb-4 text-sm font-bold">
                Link a member
              </h3>

              <div
                className={`flex flex-col items-center gap-5 rounded-2xl border p-5 sm:flex-row ${
                  isDark
                    ? "border-[#302844] bg-[#151225]"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div className="shrink-0 rounded-2xl bg-white p-3">
                  {inviteUrl ? (
                    <QRCodeSVG
                      value={inviteUrl}
                      size={176}
                      level="M"
                      includeMargin
                      bgColor="#FFFFFF"
                      fgColor="#191329"
                      aria-label="QR code to link a member to your account"
                    />
                  ) : (
                    <div className="h-44 w-44 animate-pulse rounded-lg bg-slate-100" />
                  )}
                </div>

                <div className="min-w-0 flex-1 text-center sm:text-left">
                  <p className="text-sm font-semibold">
                    Scan to connect with you
                  </p>
                  <p className={`mt-1 text-xs leading-5 ${subtleText}`}>
                    Share this QR code or link. After signing in, the person
                    who scans it will be added to your members.
                  </p>

                  <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                    <input
                      aria-label="Member invite link"
                      className={`min-w-0 flex-1 rounded-xl border px-3 py-2 text-xs ${
                        isDark
                          ? "border-[#302844] bg-[#090714] text-white"
                          : "border-slate-200 bg-slate-50 text-slate-700"
                      }`}
                      readOnly
                      value={inviteUrl}
                    />
                    <button
                      type="button"
                      onClick={copyInviteUrl}
                      disabled={!inviteUrl}
                      className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Copy size={16} />
                      Copy link
                    </button>
                  </div>

                  {copyMessage && (
                    <p
                      className={`mt-2 text-xs ${
                        copyMessage.startsWith("Could not")
                          ? "text-red-500"
                          : "text-emerald-600"
                      }`}
                      aria-live="polite"
                    >
                      {copyMessage}
                    </p>
                  )}
                </div>
              </div>
            </section>

            {/* APPEARANCE */}

            <section>
              <h3 className="mb-4 text-sm font-bold">
                Appearance
              </h3>

              <div
                className={`rounded-2xl border p-5 ${
                  isDark
                    ? "border-[#302844] bg-[#151225]"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                      isDark
                        ? "bg-[#201A35] text-emerald-300"
                        : "bg-emerald-50 text-emerald-600"
                    }`}
                  >
                    {isDark ? (
                      <Moon size={19} />
                    ) : (
                      <Sun size={19} />
                    )}
                  </div>

                  <div>
                    <p className="text-sm font-semibold">
                      Chat theme
                    </p>

                    <p className={`mt-1 text-xs ${subtleText}`}>
                      Choose your preferred appearance
                    </p>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => changeTheme("light")}
                    className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-semibold transition ${
                      theme === "light"
                        ? "border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950"
                        : isDark
                          ? "border-[#302844] text-emerald-100/70 hover:bg-[#201A35]"
                          : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <Sun size={18} />
                    Light

                    {theme === "light" && (
                      <Check size={16} />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => changeTheme("dark")}
                    className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-semibold transition ${
                      theme === "dark"
                        ? "border-emerald-500 bg-emerald-950 text-emerald-200"
                        : isDark
                          ? "border-[#302844] text-emerald-100/70 hover:bg-[#201A35]"
                          : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <Moon size={18} />
                    Dark

                    {theme === "dark" && (
                      <Check size={16} />
                    )}
                  </button>
                </div>
              </div>
            </section>

            {/* NOTIFICATIONS */}

            <section>
              <h3 className="mb-4 text-sm font-bold">
                Notifications
              </h3>

              <div
                className={`divide-y rounded-2xl border px-5 ${
                  isDark
                    ? "divide-[#302844] border-[#302844] bg-[#151225]"
                    : "divide-slate-100 border-slate-200 bg-white"
                }`}
              >
                <PreferenceRow
                  icon={Bell}
                  title="Desktop notifications"
                  description="Receive notifications when new messages arrive"
                  checked={preferences.desktopNotifications}
                  onToggle={() =>
                    updatePreference("desktopNotifications")
                  }
                  isDark={isDark}
                />

                <PreferenceRow
                  icon={Volume2}
                  title="Notification sounds"
                  description="Play a sound when a new message arrives"
                  checked={preferences.soundNotifications}
                  onToggle={() =>
                    updatePreference("soundNotifications")
                  }
                  isDark={isDark}
                />
              </div>
            </section>

            {/* PRIVACY */}

            <section>
              <h3 className="mb-4 text-sm font-bold">
                Privacy and visibility
              </h3>

              <div
                className={`divide-y rounded-2xl border px-5 ${
                  isDark
                    ? "divide-[#302844] border-[#302844] bg-[#151225]"
                    : "divide-slate-100 border-slate-200 bg-white"
                }`}
              >
                <PreferenceRow
                  icon={Eye}
                  title="Read receipts"
                  description="Allow conversation participants to see when messages are read"
                  checked={preferences.readReceipts}
                  onToggle={() =>
                    updatePreference("readReceipts")
                  }
                  isDark={isDark}
                />

                <PreferenceRow
                  icon={CircleDot}
                  title="Online visibility"
                  description="Show your online presence to other members"
                  checked={preferences.showOnlineStatus}
                  onToggle={() =>
                    updatePreference("showOnlineStatus")
                  }
                  isDark={isDark}
                />
              </div>
            </section>

            {/* SECURITY INFORMATION */}

            <section
              className={`flex items-start gap-3 rounded-2xl border p-4 ${
                isDark
                  ? "border-[#302844] bg-[#151225]"
                  : "border-emerald-100 bg-emerald-50/70"
              }`}
            >
              <Lock
                size={19}
                className="mt-0.5 shrink-0 text-emerald-600"
              />

              <div>
                <p className="text-sm font-semibold">
                  Your conversations matter
                </p>

                <p
                  className={`mt-1 text-xs leading-5 ${
                    isDark
                      ? "text-emerald-100/50"
                      : "text-slate-600"
                  }`}
                >
                  ServeNext conversations are restricted
                  according to your account permissions and
                  conversation membership.
                </p>
              </div>
            </section>

            <section
              className={`rounded-2xl border p-5 ${
                isDark
                  ? "border-[#302844] bg-[#151225]"
                  : "border-slate-200 bg-white"
              }`}
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h3 className="text-sm font-bold">
                    Sign out
                  </h3>
                  <p className={`mt-1 text-xs ${subtleText}`}>
                    Sign out of your ServeNext account on this device.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onSignOut}
                  disabled={isSigningOut}
                  className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                    isDark
                      ? "border-red-900/50 bg-red-950/30 text-red-300 hover:bg-red-950/60"
                      : "border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                  }`}
                >
                  <LogOut size={17} />
                  {isSigningOut ? "Signing out..." : "Sign out"}
                </button>
              </div>

              {signOutError && (
                <p className="mt-3 text-sm text-red-600" role="alert">
                  {signOutError}
                </p>
              )}
            </section>
          </div>
        </div>
      </section>
    );
  }

  // ==========================================
  // EMPTY CONVERSATION VIEW
  // ==========================================

  if (!chat) {
    return (
      <section
        className={`relative flex h-full min-w-0 flex-1 flex-col items-center justify-center overflow-hidden ${panelBackground}`}
      >
        <div
          className={`absolute inset-0 opacity-30 ${
            isDark
              ? "bg-[radial-gradient(circle_at_center,#7C3AED_0%,transparent_65%)]"
              : "bg-[radial-gradient(circle_at_center,#EDE9FE_0%,transparent_65%)]"
          }`}
        />

        <div className="relative flex max-w-sm flex-col items-center px-6 text-center">
          <div
            className={`mb-6 flex h-24 w-24 items-center justify-center rounded-[30px] ${
              isDark
                ? "bg-[#151225] text-emerald-300"
                : "bg-emerald-50 text-emerald-600"
            }`}
          >
            <MessageCircle size={42} strokeWidth={1.5} />
          </div>

          <h2 className="text-2xl font-bold tracking-tight">
            Welcome to ServeNext Chat
          </h2>

          <p
            className={`mt-3 text-sm leading-6 ${subtleText}`}
          >
            Connect with your members, customers and support
            teams. Select a conversation from the left to
            get started.
          </p>

          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <div
              className={`flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium ${
                isDark
                  ? "bg-[#151225] text-emerald-200"
                  : "bg-white text-slate-600 shadow-sm"
              }`}
            >
              <Users size={15} />
              Members
            </div>

            <div
              className={`flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium ${
                isDark
                  ? "bg-[#151225] text-emerald-200"
                  : "bg-white text-slate-600 shadow-sm"
              }`}
            >
              <MessageCircle size={15} />
              Groups
            </div>

            <div
              className={`flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium ${
                isDark
                  ? "bg-[#151225] text-emerald-200"
                  : "bg-white text-slate-600 shadow-sm"
              }`}
            >
              <Headphones size={15} />
              Support
            </div>
          </div>
        </div>
      </section>
    );
  }

  // ==========================================
  // CONVERSATION VIEW
  // ==========================================

  return (
    <section
      className={`flex h-full min-w-0 flex-1 flex-col overflow-hidden ${panelBackground}`}
    >
      {/* CHAT HEADER */}

      <header
        className={`flex h-[76px] shrink-0 items-center gap-3 border-b px-4 md:px-6 ${
          isDark
            ? "border-[#302844] bg-[#151225]"
            : "border-slate-200 bg-white"
        }`}
      >
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to conversations"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-emerald-600 transition hover:bg-emerald-50 md:hidden"
        >
          <ArrowLeft size={21} />
        </button>

        <Avatar
          name={chat.title}
          url={chat.avatarUrl}
        />

        <div className="min-w-0 flex-1">
          <h2 className="truncate text-sm font-bold">
            {chat.title}
          </h2>

          <div className="mt-1 flex items-center gap-2">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                chat.isOnline
                  ? "bg-emerald-500"
                  : "bg-slate-400"
              }`}
            />

            <p className={`truncate text-xs ${subtleText}`}>
              {chat.kind === "group"
                ? `${chat.membersCount ?? 0} members`
                : chat.isOnline
                  ? "Online"
                  : chat.subtitle || "Conversation"}
            </p>
          </div>
        </div>

        {chat.kind === "support" && (
          <span className="hidden rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 sm:inline-flex">
            Support
          </span>
        )}

        {chat.kind === "group" && (
          <span className="hidden rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 sm:inline-flex">
            Group
          </span>
        )}
      </header>

      {/* MESSAGE AREA */}

      <div
        className={`relative min-h-0 flex-1 overflow-y-auto px-4 py-6 md:px-8 ${
          isDark
            ? "bg-[#090714]"
            : "bg-[#F8F7FC]"
        }`}
      >
        <div className="mx-auto flex max-w-4xl flex-col gap-4">
          <div className="mb-3 self-center">
            <span
              className={`rounded-full px-4 py-2 text-[11px] ${
                isDark
                  ? "bg-[#151225] text-emerald-100/50"
                  : "bg-white text-slate-400 shadow-sm"
              }`}
            >
              This is the beginning of your conversation
            </span>
          </div>

          {isLoadingMessages ? (
            <div className="space-y-5 py-4">
              {[0, 1, 2, 3].map((item) => (
                <div
                  key={item}
                  className={`flex ${
                    item % 2 === 0
                      ? "justify-start"
                      : "justify-end"
                  }`}
                >
                  <div
                    className={`h-16 w-52 animate-pulse rounded-2xl ${
                      isDark
                        ? "bg-[#151225]"
                        : "bg-slate-200"
                    }`}
                  />
                </div>
              ))}
            </div>
          ) : messagesError ? (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"
            >
              <p className="font-semibold">Could not load conversation</p>
              <p className="mt-1 whitespace-pre-wrap break-words">
                {messagesError}
              </p>
            </div>
          ) : messages.length === 0 ? (
            <div className="flex flex-col items-center py-16 text-center">
              <div
                className={`flex h-14 w-14 items-center justify-center rounded-2xl ${
                  isDark
                    ? "bg-[#151225] text-emerald-300"
                    : "bg-emerald-50 text-emerald-600"
                }`}
              >
                <MessageCircle size={25} />
              </div>

              <p className="mt-4 text-sm font-semibold">
                No messages yet
              </p>

              <p className={`mt-1 text-xs ${subtleText}`}>
                {onSendMessage
                  ? "Send the first message to get the conversation started."
                  : "This member is linked. Message sending is not configured yet."}
              </p>
            </div>
          ) : (
            messages.map((message) => {
              const isMine =
                message.sender_id === currentUser.id;

              const body =
                message.content ||
                (message.message_type === "image"
                  ? "Image attachment"
                  : message.message_type === "file"
                    ? "File attachment"
                    : "");

              return (
                <div
                  key={message.id}
                  className={`flex ${
                    isMine
                      ? "justify-end"
                      : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] sm:max-w-[75%] ${
                      isMine
                        ? "items-end"
                        : "items-start"
                    } flex flex-col`}
                  >
                    {!isMine &&
                      chat.kind === "group" &&
                      message.sender_name && (
                        <span
                          className={`mb-1 ml-2 text-[11px] font-semibold ${subtleText}`}
                        >
                          {message.sender_name}
                        </span>
                      )}

                    <div
                      className={`rounded-2xl px-4 py-3 shadow-sm ${
                        isMine
                          ? "rounded-br-md bg-emerald-600 text-white"
                          : isDark
                            ? "rounded-bl-md border border-[#302844] bg-[#151225] text-white"
                            : "rounded-bl-md border border-slate-100 bg-white text-slate-800"
                      }`}
                    >
                      {body && (
                        <p className="whitespace-pre-wrap break-words text-sm leading-6">
                          {body}
                        </p>
                      )}

                      {message.attachments.map((attachment) => (
                        <a
                          key={attachment.path}
                          href={attachment.url}
                          target="_blank"
                          rel="noreferrer"
                          download={attachment.name}
                          className="mt-2 block max-w-full overflow-hidden rounded-xl"
                        >
                          {attachment.content_type.startsWith("image/") &&
                          attachment.url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={attachment.url}
                              alt={attachment.name}
                              className="max-h-72 max-w-full rounded-xl object-contain"
                            />
                          ) : (
                            <span
                              className={`block max-w-[260px] truncate rounded-lg px-3 py-2 text-xs ${
                                isMine
                                  ? "bg-white/15 text-white"
                                  : isDark
                                    ? "bg-white/5 text-white"
                                    : "bg-slate-100 text-slate-700"
                              }`}
                            >
                              {attachment.name}
                            </span>
                          )}
                        </a>
                      ))}

                      <div
                        className={`mt-2 flex items-center justify-end gap-1.5 ${
                          isMine
                            ? "text-emerald-100/80"
                            : isDark
                              ? "text-emerald-100/40"
                              : "text-slate-400"
                        }`}
                      >
                        <span className="text-[10px]">
                          {formatMessageTime(
                            message.created_at
                          )}
                        </span>

                        {isMine &&
                          (message.delivery_status === "read" ? (
                            <CheckCheck size={14} />
                          ) : message.delivery_status ===
                            "delivered" ? (
                            <CheckCheck size={14} />
                          ) : (
                            <Check size={14} />
                          ))}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {onSendMessage ? (
        <>
          {sendError && (
            <div className="border-t border-red-200 bg-red-50 px-5 py-2 text-xs text-red-600">
              {sendError}
            </div>
          )}

          <div
            className={`shrink-0 border-t ${
              isDark
                ? "border-[#302844] bg-[#151225]"
                : "border-slate-200 bg-white"
            }`}
          >
            <ChatInput
              theme={theme}
              onSend={async (payload) => {
                if (!chat || !onSendMessage || isSending) return;
                setIsSending(true);
                setSendError(null);
                try {
                  await onSendMessage(chat.id, payload);
                } finally {
                  setIsSending(false);
                }
              }}
              onSendError={(error) => {
                setSendError(
                  error instanceof Error
                    ? error.message
                    : "Your message could not be sent. Please try again."
                );
              }}
              disabled={!isConversationReady}
              isSending={isSending}
              placeholder={
                isConversationReady
                  ? "Write a message..."
                  : "Opening conversation..."
              }
            />
          </div>
        </>
      ) : (
        <div
          className={`shrink-0 border-t px-5 py-4 text-center text-xs ${
            isDark
              ? "border-[#302844] bg-[#151225] text-emerald-100/50"
              : "border-slate-200 bg-white text-slate-500"
          }`}
        >
          Messaging will be available when the message service is connected.
        </div>
      )}
    </section>
  );
}