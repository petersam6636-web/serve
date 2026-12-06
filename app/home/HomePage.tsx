"use client";

import {
  useEffect,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import useApp from "@/lib/useApp";
import { supabase } from "@/lib/supabase-client.js";
import {
  getThemeSnapshot,
  subscribeToTheme,
  setAppTheme,
} from "@/lib/theme";
import {
  getConversation,
  getGroupConversation,
  getMessageAttachments,
  getUserGroups,
  getUnreadConversationSummaries,
  hydrateRealtimeMessage,
  markConversationMessagesRead,
  sendConversationMessage,
  createGroupConversation,
  deleteConversationMessage,
  type GroupConversation,
} from "@/lib/conversation-service";
import type { Message } from "@/types";
import type { ChatInputPayload } from "@/components/ChatInput";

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

function toChatMessage(
  message: Message,
  currentUserId: string
): ChatMessageItem | null {
  const isMine = message.sender_id === currentUserId;
  if (isMine ? message.user_delete : message.link_delete) return null;

  return {
    id: message.id,
    sender_id: message.sender_id,
    content: message.content,
    attachments: getMessageAttachments(message),
    created_at: message.created_at,
    delivery_status: message.is_read ? "read" : undefined,
  };
}

function toGroupChat(group: GroupConversation): ChatListItem {
  return {
    id: group.conversation_id,
    title: group.name,
    subtitle: group.description,
    kind: "group",
    preview: group.description || `${group.members_count} members`,
    lastMessageAt: group.created_at,
    membersCount: group.members_count,
  };
}

function toVisibleChatMessages(
  messages: Message[],
  currentUserId: string
): ChatMessageItem[] {
  return messages
    .map((message) => toChatMessage(message, currentUserId))
    .filter((message): message is ChatMessageItem => message !== null);
}

export default function HomePage({
  authenticatedUserId,
  currentUser,
  members,
  membersError,
  initialTheme,
}: HomePageProps) {
  const { setAuthenticatedId } = useApp();
  const router = useRouter();

  const [unreadSummaries, setUnreadSummaries] = useState<
    Awaited<ReturnType<typeof getUnreadConversationSummaries>>
  >({});
  const [unreadError, setUnreadError] = useState<string | null>(null);
  const [groups, setGroups] = useState<ChatListItem[]>([]);
  const [groupsError, setGroupsError] = useState<string | null>(null);

  const chats: ChatListItem[] = useMemo(
    () =>
      [
        ...members.map((member) => ({
          id: member.user_id,
          title: member.full_name.trim() || member.email,
          subtitle: member.email,
          kind: "member" as const,
          preview:
            unreadSummaries[member.user_id]?.preview ??
            member.email ??
            member.phone_number ??
            "Linked member",
          unreadCount: unreadSummaries[member.user_id]?.unreadCount ?? 0,
          lastMessageAt: unreadSummaries[member.user_id]?.lastMessageAt ?? null,
        })),
        ...groups,
      ].sort((left, right) => {
        const unreadDifference =
          (right.unreadCount ?? 0) - (left.unreadCount ?? 0);
        if (unreadDifference !== 0) return unreadDifference;
        if (left.unreadCount && right.unreadCount) {
          return (
            new Date(right.lastMessageAt ?? 0).getTime() -
            new Date(left.lastMessageAt ?? 0).getTime()
          );
        }
        return 0;
      }),
    [members, groups, unreadSummaries]
  );
  const isLoadingChats = false;
  const chatsError = membersError;

  // ==========================================
  // SHARED STATE
  // ==========================================

  const [selectedChatId, setSelectedChatId] = useState<
    string | null
  >(null);

  const [activeView, setActiveView] =
    useState<ChatView>("conversation");

  const [theme, setTheme] = useState<ChatTheme>(initialTheme);

  const [preferences, setPreferences] =
    useState<ChatPreferences>(DEFAULT_PREFERENCES);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [conversationUserId, setConversationUserId] = useState<string | null>(
    null
  );
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [messagesError, setMessagesError] = useState<string | null>(null);

  useEffect(() => {
    setAuthenticatedId(authenticatedUserId);
  }, [authenticatedUserId, setAuthenticatedId]);

  useEffect(() => {
    let active = true;

    void getUnreadConversationSummaries(authenticatedUserId)
      .then((summaries) => {
        if (active) {
          setUnreadSummaries(summaries);
          setUnreadError(null);
        }
      })
      .catch((error: unknown) => {
        console.error("Failed to load unread message counts:", error);
        if (active) {
          setUnreadError(
            error instanceof Error ? error.message : String(error)
          );
        }
      });

    return () => {
      active = false;
    };
  }, [authenticatedUserId]);

  useEffect(() => {
    let active = true;

    void getUserGroups(authenticatedUserId)
      .then((loadedGroups) => {
        if (active) {
          setGroups(loadedGroups.map(toGroupChat));
          setGroupsError(null);
        }
      })
      .catch((error: unknown) => {
        console.error("Failed to load groups:", error);
        if (active) {
          setGroupsError(
            error instanceof Error ? error.message : String(error)
          );
        }
      });

    return () => {
      active = false;
    };
  }, [authenticatedUserId]);

  useEffect(() => {
    const syncTheme = () => setTheme(getThemeSnapshot());
    return subscribeToTheme(syncTheme);
  }, []);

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

  useEffect(() => {
    let active = true;

    setConversationId(null);
    setConversationUserId(null);
    setMessages([]);
    setMessagesError(null);

    if (!selectedChatId) {
      setIsLoadingMessages(false);
      return () => {
        active = false;
      };
    }

    setIsLoadingMessages(true);

    const loadConversation = () =>
      selectedChat?.kind === "group"
        ? getGroupConversation(authenticatedUserId, selectedChatId)
        : getConversation(authenticatedUserId, selectedChatId);

    void loadConversation()
      .then((conversation) => {
        if (!active) return;
        setConversationId(conversation.conversation_id);
        setConversationUserId(selectedChatId);
        return markConversationMessagesRead(
          conversation.conversation_id,
          authenticatedUserId
        ).then(loadConversation);
      })
      .then((conversation) => {
        if (!active || !conversation) return;
        setConversationId(conversation.conversation_id);
        setConversationUserId(selectedChatId);
        setMessages(
          toVisibleChatMessages(
            conversation.messages,
            authenticatedUserId
          ).sort(
            (left, right) =>
              new Date(left.created_at).getTime() -
              new Date(right.created_at).getTime()
          )
        );
        void getUnreadConversationSummaries(authenticatedUserId)
          .then((summaries) => {
            if (active) {
              setUnreadSummaries(summaries);
              setUnreadError(null);
            }
          })
          .catch((error: unknown) => {
            console.error("Failed to refresh unread message counts:", error);
            if (active) {
              setUnreadError(
                error instanceof Error ? error.message : String(error)
              );
            }
          });
      })
      .catch((error: unknown) => {
        console.error("Failed to load conversation:", error);
        if (active) {
          setMessagesError(
            error instanceof Error
              ? error.message
              : "Could not load this conversation."
          );
        }
      })
      .finally(() => {
        if (active) setIsLoadingMessages(false);
      });

    return () => {
      active = false;
    };
  }, [authenticatedUserId, selectedChatId, selectedChat?.kind]);

  useEffect(() => {
    if (!conversationId || !selectedChatId) return;

    let active = true;
    const channel = supabase
      .channel(`conversation:${conversationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "conversations",
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          if (!active) return;

          void hydrateRealtimeMessage(payload.new)
            .then((message: Message) => {
              if (!active) return;
              const visibleMessage = toChatMessage(message, authenticatedUserId);
              if (!visibleMessage) return;

              setMessages((current) => {
                if (current.some((item) => item.id === message.id)) {
                  return current;
                }

                return [...current, visibleMessage].sort(
                  (left, right) =>
                    new Date(left.created_at).getTime() -
                    new Date(right.created_at).getTime()
                );
              });
              void getUnreadConversationSummaries(authenticatedUserId)
                .then(setUnreadSummaries)
                .catch((error: unknown) => {
                  console.error("Failed to refresh unread message counts:", error);
                  setUnreadError(
                    error instanceof Error ? error.message : String(error)
                  );
                });
            })
            .catch((error: unknown) => {
              if (!active) return;

              console.error("Could not load a new message:", error);
              setMessagesError("A new message could not be displayed.");
            });
        }
      )
      .subscribe((status) => {
        if (
          active &&
          (status === "CHANNEL_ERROR" || status === "TIMED_OUT")
        ) {
          setMessagesError(
            "Live message updates are unavailable. Refresh to reconnect."
          );
        }
      });

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [authenticatedUserId, conversationId, selectedChatId]);

  // ==========================================
  // OPEN CONVERSATION
  // ==========================================

  const handleSelectChat = (chatId: string) => {
    setSelectedChatId(chatId);
    setActiveView("conversation");
  };

  const handleSendMessage = async (
    recipientUserId: string,
    payload: ChatInputPayload
  ) => {
    if (
      !conversationId ||
      conversationUserId !== recipientUserId ||
      selectedChatId !== recipientUserId
    ) {
      throw new Error("The conversation is still loading. Please try again.");
    }

    await sendConversationMessage(
      conversationId,
      authenticatedUserId,
      payload
    );

    const conversation =
      selectedChat?.kind === "group"
        ? await getGroupConversation(authenticatedUserId, recipientUserId)
        : await getConversation(authenticatedUserId, recipientUserId);
    setMessages(
      toVisibleChatMessages(
        conversation.messages,
        authenticatedUserId
      ).sort(
        (left, right) =>
          new Date(left.created_at).getTime() -
          new Date(right.created_at).getTime()
      )
    );
  };

  const handleCreateGroup = async (
    name: string,
    description: string,
    participantUserIds: string[]
  ) => {
    const group = await createGroupConversation(
      authenticatedUserId,
      name,
      description,
      participantUserIds
    );
    const chat = toGroupChat(group);
    setGroups((current) => [
      chat,
      ...current.filter((item) => item.id !== chat.id),
    ]);
    setSelectedChatId(chat.id);
    setActiveView("conversation");
  };

  const handleDeleteMessage = async (
    chatId: string,
    messageId: string,
    mode: "for-me" | "permanently"
  ) => {
    if (!conversationId || selectedChatId !== chatId) {
      throw new Error("The conversation is not ready. Please try again.");
    }

    await deleteConversationMessage(
      conversationId,
      messageId,
      authenticatedUserId,
      mode
    );

    const conversation =
      selectedChat?.kind === "group"
        ? await getGroupConversation(authenticatedUserId, chatId)
        : await getConversation(authenticatedUserId, chatId);
    setMessages(
      toVisibleChatMessages(
        conversation.messages,
        authenticatedUserId
      ).sort(
        (left, right) =>
          new Date(left.created_at).getTime() -
          new Date(right.created_at).getTime()
      )
    );
    try {
      const summaries = await getUnreadConversationSummaries(authenticatedUserId);
      setUnreadSummaries(summaries);
      setUnreadError(null);
    } catch (error) {
      console.error("Could not refresh unread messages after deletion:", error);
      setUnreadError(error instanceof Error ? error.message : String(error));
    }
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
    if (activeView !== "conversation") {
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

  const handleSignOut = async () => {
    setIsSigningOut(true);
    setSignOutError(null);

    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;

      setAuthenticatedId(null);
      router.replace("/");
    } catch (error) {
      console.error("Failed to sign out:", error);
      setSignOutError("Could not sign out. Please try again.");
    } finally {
      setIsSigningOut(false);
    }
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
            unreadError={unreadError}
            groupsError={groupsError}
            onSelectChat={handleSelectChat}
            onOpenSettings={handleOpenSettings}
            onNewGroup={() => setActiveView("create-group")}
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
            members={members}
            chat={selectedChat}
            messages={
              selectedChat && selectedChat.id === selectedChatId
                ? messages
                : []
            }
            isLoadingMessages={isLoadingMessages}
            messagesError={messagesError}
            isConversationReady={
              Boolean(conversationId) &&
              conversationUserId === selectedChatId
            }
            view={activeView}
            theme={theme}
            preferences={preferences}
            onBack={handleBack}
            onSendMessage={handleSendMessage}
            onDeleteMessage={handleDeleteMessage}
            onCreateGroup={handleCreateGroup}
            onThemeChange={handleThemeChange}
            onPreferencesChange={handlePreferencesChange}
            onSignOut={handleSignOut}
            isSigningOut={isSigningOut}
            signOutError={signOutError}
          />
        </section>
      </div>
    </main>
  );
}