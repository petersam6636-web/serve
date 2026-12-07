"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import {
  Search,
  Settings,
  Plus,
  MessageCircle,
  Users,
  Headphones,
  MoreVertical,
} from "lucide-react";

import type {
  ChatListItem,
  ChatUser,
  ChatTheme,
} from "./chat.types";

interface LeftPanelProps {
  currentUser: ChatUser;

  chats: ChatListItem[];

  selectedChatId: string | null;

  theme: ChatTheme;

  isLoading?: boolean;

  error?: string | null;

  unreadError?: string | null;

  activityError?: string | null;

  onSelectChat: (chatId: string) => void;

  onOpenSettings: () => void;

  onNewChat?: () => void;

  onNewGroup?: () => void;
}

type FilterType = "all" | "unread" | "members" | "groups";

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function formatChatTime(value?: string | null): string {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const today = new Date();

  const sameDay =
    date.getDate() === today.getDate() &&
    date.getMonth() === today.getMonth() &&
    date.getFullYear() === today.getFullYear();

  if (sameDay) {
    return date.toLocaleTimeString("en-GH", {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return date.toLocaleDateString("en-GH", {
    day: "numeric",
    month: "short",
  });
}

function Avatar({
  name,
  url,
  online,
  size = "normal",
}: {
  name: string;
  url?: string | null;
  online?: boolean;
  size?: "normal" | "small";
}) {
  const dimensions =
    size === "small" ? "h-10 w-10" : "h-12 w-12";

  return (
    <div className="relative shrink-0">
      <div
        className={`${dimensions} flex items-center justify-center overflow-hidden rounded-full bg-emerald-100 text-sm font-bold text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200`}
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

      {online && (
        <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-emerald-500 dark:border-[#151225]" />
      )}
    </div>
  );
}

export default function LeftPanel({
  currentUser,
  chats,
  selectedChatId,
  theme,
  isLoading = false,
  error,
  unreadError,
  activityError,
  onSelectChat,
  onOpenSettings,
  onNewChat,
  onNewGroup,
}: LeftPanelProps) {
  const [search, setSearch] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const [filter, setFilter] =
    useState<FilterType>("all");

  const isDark = theme === "dark";

  useEffect(() => {
    if (!menuOpen) return;

    const closeOnOutsideClick = (event: PointerEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    };

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);

    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [menuOpen]);

  const filteredChats = useMemo(() => {
    const normalizedSearch = search
      .trim()
      .toLowerCase();

    return chats.filter((chat) => {
      const matchesSearch =
        chat.title.toLowerCase().includes(normalizedSearch) ||
        (chat.subtitle ?? "")
          .toLowerCase()
          .includes(normalizedSearch);

      const isGroup = chat.kind === "group";
      const matchesFilter =
        filter === "all" ||
        (filter === "unread" && (chat.unreadCount ?? 0) > 0) ||
        (filter === "members" && !isGroup) ||
        (filter === "groups" && isGroup);

      return matchesSearch && matchesFilter;
    });
  }, [chats, search, filter]);

  const unreadTotal = chats.reduce(
    (total, chat) => total + (chat.unreadCount ?? 0),
    0
  );

  const filters: {
    id: FilterType;
    label: string;
  }[] = [
    { id: "all", label: "All" },
    { id: "unread", label: "Unread" },
    { id: "members", label: "Members" },
    { id: "groups", label: "Groups" },
  ];

  return (
    <aside
      className={`flex h-full w-full flex-col overflow-hidden pb-24 md:pb-0 ${
        isDark
          ? "bg-[#090714] text-white"
          : "bg-white text-slate-900"
      }`}
    >
      {/* HEADER */}

      <div className="px-5 pb-4 pt-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-lg shadow-emerald-600/20">
              <MessageCircle size={21} />
            </div>

            <div>
              <h1 className="text-lg font-bold tracking-tight">
                ServeNext
              </h1>

              <p
                className={`text-xs ${
                  isDark
                    ? "text-emerald-200/60"
                    : "text-slate-500"
                }`}
              >
                Messages
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onNewChat && (
              <button
                type="button"
                onClick={onNewChat}
                aria-label="Start a new conversation"
                title="New conversation"
                className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${
                  isDark
                    ? "text-emerald-200 hover:bg-[#151225]"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <Plus size={21} />
              </button>
            )}

            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                aria-label="Open chat menu"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                title="More options"
                className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${
                  isDark
                    ? "text-emerald-200 hover:bg-[#151225]"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <MoreVertical size={20} />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  aria-label="Chat options"
                  className={`absolute right-0 top-[calc(100%+8px)] z-50 w-52 origin-top-right rounded-2xl p-2 shadow-xl ring-1 chat-pop-in ${
                    isDark
                      ? "bg-[#201A35] text-[#F5F3FF] shadow-black/40 ring-[#302844]"
                      : "bg-white text-[#191329] shadow-slate-900/15 ring-[#E8E2F0]"
                  }`}
                >
                  {onNewGroup && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onNewGroup();
                      }}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition ${
                        isDark ? "hover:bg-white/[0.07]" : "hover:bg-[#F1EDFA]"
                      }`}
                    >
                      <Users size={17} className="text-emerald-600" />
                      Create group
                    </button>
                  )}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenSettings();
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition ${
                      isDark ? "hover:bg-white/[0.07]" : "hover:bg-[#F1EDFA]"
                    }`}
                  >
                    <Settings size={17} className="text-emerald-600" />
                    Settings
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ACCOUNT */}

      </div>

      {/* SEARCH */}

      <div className="px-5 pb-4">
        <div
          className={`flex h-11 items-center gap-3 rounded-xl px-3 ${
            isDark
              ? "bg-[#151225]"
              : "bg-slate-100"
          }`}
        >
          <Search
            size={18}
            className={
              isDark
                ? "text-emerald-200/60"
                : "text-slate-400"
            }
          />

          <input
            type="search"
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            placeholder="Search members..."
            aria-label="Search members"
            className={`w-full bg-transparent text-sm outline-none placeholder:text-slate-400 ${
              isDark
                ? "text-white"
                : "text-slate-900"
            }`}
          />
        </div>
      </div>

      {/* FILTERS */}

      <div className="flex items-center gap-2 overflow-x-auto px-5 pb-4">
        {filters.map((item) => {
          const active = filter === item.id;

          return (
            <button
              type="button"
              key={item.id}
              onClick={() => setFilter(item.id)}
              className={`shrink-0 rounded-full px-3 py-2 text-xs font-semibold transition ${
                active
                  ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/20"
                  : isDark
                    ? "bg-[#151225] text-emerald-100/70 hover:bg-[#201A35]"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {item.label}
            </button>
          );
        })}

        {unreadTotal > 0 && (
          <span
            className={`ml-auto text-xs ${
              isDark ? "text-[#A78BFA]" : "text-[#7C3AED]"
            }`}
          >
            {unreadTotal} unread
          </span>
        )}
      </div>

      {/* SECTION TITLE */}

      <div className="flex items-center justify-between px-5 pb-3">
        <h2
          className={`text-xs font-bold uppercase tracking-wider ${
            isDark
              ? "text-emerald-200/60"
              : "text-slate-400"
          }`}
        >
          Members
        </h2>

        <span
          className={`text-xs ${
            isDark
              ? "text-emerald-200/50"
              : "text-slate-400"
          }`}
        >
          {chats.length}
        </span>
      </div>

      {/* CHAT LIST */}

      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
        {isLoading ? (
          <div className="space-y-3 px-2">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="flex animate-pulse items-center gap-3 p-3"
              >
                <div
                  className={`h-12 w-12 rounded-full ${
                    isDark
                      ? "bg-[#302844]"
                      : "bg-slate-200"
                  }`}
                />

                <div className="flex-1 space-y-2">
                  <div
                    className={`h-3 w-2/3 rounded ${
                      isDark
                        ? "bg-[#302844]"
                        : "bg-slate-200"
                    }`}
                  />

                  <div
                    className={`h-2.5 w-1/2 rounded ${
                      isDark
                        ? "bg-[#302844]"
                        : "bg-slate-200"
                    }`}
                  />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="px-4 py-8 text-center">
            <p className="text-sm font-semibold text-red-500">
              Could not load linked members
            </p>

            <p className="mt-2 break-words text-xs text-slate-500">
              {error}
            </p>
          </div>
        ) : filteredChats.length === 0 ? (
          <div className="flex flex-col items-center px-5 py-12 text-center">
            <div
              className={`mb-4 flex h-14 w-14 items-center justify-center rounded-2xl ${
                isDark
                  ? "bg-[#151225] text-emerald-300"
                  : "bg-emerald-50 text-emerald-600"
              }`}
            >
              {filter === "groups" ? (
                <Users size={25} />
              ) : (
                <MessageCircle size={25} />
              )}
            </div>

            {filter === "unread" && unreadError ? (
              <p
                role="alert"
                className="max-w-[240px] text-xs leading-5 text-red-600"
              >
                Could not load unread messages: {unreadError}
              </p>
            ) : (
              <>
                <h3 className="text-sm font-semibold">
                  {search
                    ? "No results found"
                    : filter === "unread"
                      ? "No unread conversations"
                      : filter === "groups"
                        ? "No groups yet"
                        : filter === "members"
                          ? "No linked members"
                          : "No linked members yet"}
                </h3>

                <p
                  className={`mt-2 max-w-[220px] text-xs leading-5 ${
                    isDark
                      ? "text-emerald-100/50"
                      : "text-slate-500"
                  }`}
                >
                  {search
                    ? "Try searching with another name."
                    : filter === "unread"
                      ? "New messages will appear here."
                      : "Members connected to your account will appear here."}
                </p>
              </>
            )}
          </div>
        ) : (
          <>
            {unreadError && (
              <p
                role="alert"
                className="mx-3 mb-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"
              >
                Could not load unread messages: {unreadError}
              </p>
            )}
            {activityError && (
              <p
                role="alert"
                className="mx-3 mb-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"
              >
                Could not sort recent chats: {activityError}
              </p>
            )}
            <div className="space-y-1">
              {filteredChats.map((chat) => {
                const active =
                  selectedChatId === chat.id;

                const unread = chat.unreadCount ?? 0;

                return (
                  <button
                    type="button"
                    key={chat.id}
                    onClick={() => onSelectChat(chat.id)}
                    className={`flex w-full items-center gap-3 rounded-2xl p-3 text-left transition ${
                      active
                        ? isDark
                          ? "bg-[#452577]"
                          : "bg-emerald-50"
                        : isDark
                          ? "hover:bg-[#151225]"
                          : "hover:bg-slate-50"
                    }`}
                  >
                    <Avatar
                      name={chat.title}
                      url={chat.avatarUrl}
                      online={chat.isOnline}
                    />

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="truncate text-sm font-semibold">
                            {chat.title}
                          </span>

                          {chat.kind === "group" && (
                            <Users
                              size={13}
                              className="shrink-0 text-emerald-500"
                            />
                          )}

                          {chat.kind === "support" && (
                            <Headphones
                              size={13}
                              className="shrink-0 text-emerald-500"
                            />
                          )}
                        </div>

                        <span
                          className={`shrink-0 text-[10px] ${
                            unread > 0
                              ? isDark
                                ? "font-semibold text-[#A78BFA]"
                                : "font-semibold text-[#7C3AED]"
                              : isDark
                                ? "text-emerald-100/40"
                                : "text-slate-400"
                          }`}
                        >
                          {formatChatTime(chat.lastMessageAt)}
                        </span>
                      </div>

                      <div className="mt-1 flex items-center justify-between gap-2">
                        <p
                          className={`truncate text-xs ${
                            isDark
                              ? "text-emerald-100/50"
                              : "text-slate-500"
                          }`}
                        >
                          {chat.preview ||
                            (chat.kind === "group"
                              ? "Group conversation"
                              : chat.kind === "support"
                                ? "Support conversation"
                                : "Start a conversation")}
                        </p>

                        {unread > 0 && (
                          <span
                            className={`flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-[10px] font-bold ${
                              isDark
                                ? "bg-[#A78BFA] text-[#090714]"
                                : "bg-[#7C3AED] text-white"
                            }`}
                          >
                            {unread > 99 ? "99+" : unread}
                          </span>
                        )}
                      </div>

                      {chat.kind === "group" &&
                        typeof chat.membersCount === "number" && (
                          <p
                            className={`mt-1 text-[10px] ${
                              isDark
                                ? "text-emerald-200/40"
                                : "text-slate-400"
                            }`}
                          >
                            {typeof chat.onlineMembersCount === "number"
                              ? `${chat.onlineMembersCount} online · ${chat.membersCount} members`
                              : `${chat.membersCount} members`}
                          </p>
                        )}
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* FOOTER */}

    </aside>
  );
}