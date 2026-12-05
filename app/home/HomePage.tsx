"use client";

import {
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import useApp from "@/lib/useApp";
import {
  getServerThemeSnapshot,
  getThemeSnapshot,
  setAppTheme,
  subscribeToTheme,
} from "@/lib/theme";

import LeftPanel from "./LeftPanel";
import RightPanel from "./RightPanel";

import type {
  ChatPreferences,
  ChatListItem,
  ChatMessageItem,
  ChatTheme,
  ChatView,
  HomePageProps,
} from "./chat.types";

const DEFAULT_PREFERENCES: ChatPreferences = {
  desktopNotifications: true,
  soundNotifications: true,
  readReceipts: true,
  showOnlineStatus: true,
};

export default function HomePage({
  authenticatedUserId,
  currentUser,
  members,
  membersError,
}: HomePageProps) {
  const { setAuthenticatedId } = useApp();

  const chats: ChatListItem[] = useMemo(
    () =>
      members.map((member) => ({
        id: member.user_id,
        title: member.full_name.trim() || member.email,
        subtitle: member.email,
        kind: "member" as const,
        preview: "Start a conversation",
      })),
    [members]
  );
  const isLoadingChats = false;
  const chatsError = membersError;
  const messagesByChatId: Record<string, ChatMessageItem[]> = {};

  // ==========================================
  // SHARED STATE
  // ==========================================

  const [selectedChatId, setSelectedChatId] = useState<
    string | null
  >(null);

  const [activeView, setActiveView] =
    useState<ChatView>("conversation");

  const theme = useSyncExternalStore(
    subscribeToTheme,
    getThemeSnapshot,
    getServerThemeSnapshot
  );

  const [preferences, setPreferences] =
    useState<ChatPreferences>(DEFAULT_PREFERENCES);

  useEffect(() => {
    setAuthenticatedId(authenticatedUserId);
  }, [authenticatedUserId, setAuthenticatedId]);

  // ==========================================
  // RESTORE LOCAL CHAT PREFERENCES
  // ==========================================

  useEffect(() => {
    try {
      const savedPreferences = localStorage.getItem(
        "servenext-chat-preferences"
      );

      if (savedPreferences) {
        const parsed: unknown = JSON.parse(savedPreferences);

        if (
          typeof parsed === "object" &&
          parsed !== null
        ) {
          const saved = parsed as Partial<ChatPreferences>;

          setPreferences((previous) => ({
            ...previous,
            desktopNotifications:
              typeof saved.desktopNotifications === "boolean"
                ? saved.desktopNotifications
                : previous.desktopNotifications,
            soundNotifications:
              typeof saved.soundNotifications === "boolean"
                ? saved.soundNotifications
                : previous.soundNotifications,
            readReceipts:
              typeof saved.readReceipts === "boolean"
                ? saved.readReceipts
                : previous.readReceipts,
            showOnlineStatus:
              typeof saved.showOnlineStatus === "boolean"
                ? saved.showOnlineStatus
                : previous.showOnlineStatus,
          }));
        }
      }
    } catch {
      // Keep the default settings if stored preferences
      // cannot be read.
    }
  }, []);

  // ==========================================
  // SELECTED CHAT
  // ==========================================

  const selectedChat =
    chats.find((chat) => chat.id === selectedChatId) ??
    null;

  // ==========================================
  // OPEN CONVERSATION
  // ==========================================

  const handleSelectChat = (chatId: string) => {
    setSelectedChatId(chatId);
    setActiveView("conversation");
  };

  // ==========================================
  // OPEN SETTINGS
  // ==========================================

  const handleOpenSettings = () => {
    setActiveView("settings");
  };

  // ==========================================
  // MOBILE BACK NAVIGATION
  // ==========================================

  const handleBack = () => {
    if (activeView === "settings") {
      setActiveView("conversation");
      return;
    }

    setSelectedChatId(null);
  };

  // ==========================================
  // THEME
  // ==========================================

  const handleThemeChange = (nextTheme: ChatTheme) => {
    setAppTheme(nextTheme);
  };

  // ==========================================
  // CHAT PREFERENCES
  // ==========================================

  const handlePreferencesChange = (
    nextPreferences: ChatPreferences
  ) => {
    setPreferences(nextPreferences);

    try {
      localStorage.setItem(
        "servenext-chat-preferences",
        JSON.stringify(nextPreferences)
      );
    } catch {
      // Preferences still work in the current session.
    }
  };

  // ==========================================
  // RESPONSIVE NAVIGATION
  // ==========================================

  const showLeftPanelOnMobile =
    activeView === "conversation" &&
    selectedChatId === null;

  return (
    <main
      data-theme={theme}
      className={`h-[100dvh] w-full overflow-hidden p-0 ${
        theme === "dark"
          ? "bg-[#090714]"
          : "bg-[#F8F7FC]"
      }`}
    >
      <div
        className={`mx-auto flex h-full w-full max-w-[1600px] overflow-hidden md:my-0 md:h-full md:border md:shadow-2xl ${
          theme === "dark"
            ? "border-[#302844] bg-[#090714] md:shadow-black/30"
            : "border-slate-200 bg-white md:shadow-slate-200/50"
        } md:rounded-2xl`}
      >
        {/* ===================================
            LEFT PANEL
        ==================================== */}

        <aside
          className={`${
            showLeftPanelOnMobile
              ? "flex"
              : "hidden"
          } h-full w-full shrink-0 md:flex md:w-[350px] lg:w-[380px]`}
        >
          <LeftPanel
            currentUser={currentUser}
            chats={chats}
            selectedChatId={selectedChatId}
            theme={theme}
            isLoading={isLoadingChats}
            error={chatsError}
            onSelectChat={handleSelectChat}
            onOpenSettings={handleOpenSettings}
          />
        </aside>

        {/* ===================================
            RIGHT PANEL
        ==================================== */}

        <section
          className={`${
            showLeftPanelOnMobile
              ? "hidden"
              : "flex"
          } min-w-0 h-full flex-1 md:flex`}
        >
          <RightPanel
            currentUser={currentUser}
            chat={selectedChat}
            messages={
              selectedChat
                ? messagesByChatId[selectedChat.id] ?? []
                : []
            }
            view={activeView}
            theme={theme}
            preferences={preferences}
            onBack={handleBack}
            onThemeChange={handleThemeChange}
            onPreferencesChange={handlePreferencesChange}
          />
        </section>
      </div>
    </main>
  );
}