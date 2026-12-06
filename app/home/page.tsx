import { Suspense } from "react";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import type { Member } from "@/types";
import ChatHomePage from "./HomePage";
import type { ChatTheme, ChatUser } from "./chat.types";

function isMember(value: unknown): value is Member {
  if (typeof value !== "object" || value === null) return false;

  return (
    "id" in value &&
    typeof value.id === "string" &&
    "user_id" in value &&
    typeof value.user_id === "string" &&
    "email" in value &&
    typeof value.email === "string" &&
    "phone_number" in value &&
    (typeof value.phone_number === "string" || value.phone_number === null) &&
    "full_name" in value &&
    typeof value.full_name === "string" &&
    "created_at" in value &&
    typeof value.created_at === "string" &&
    "updated_at" in value &&
    typeof value.updated_at === "string"
  );
}

function parseMembers(data: unknown): Member[] {
  if (!Array.isArray(data)) {
    throw new Error("The getMembers RPC returned an invalid response.");
  }

  const members = data.filter(isMember);
  if (members.length !== data.length) {
    throw new Error("The getMembers RPC returned invalid member data.");
  }

  return members;
}

function parseLinkedUserIds(data: unknown): string[] {
  if (!Array.isArray(data)) {
    throw new Error("The links query returned an invalid response.");
  }

  const userIds: string[] = [];

  for (const link of data) {
    if (
      typeof link !== "object" ||
      link === null ||
      !("link_user_id" in link) ||
      typeof link.link_user_id !== "string"
    ) {
      throw new Error("The links query returned invalid link data.");
    }

    userIds.push(link.link_user_id);
  }

  return [...new Set(userIds)];
}

export default function HomePage() {
  return (
    <Suspense fallback={<HomeLoading />}>
      <AuthenticatedHome />
    </Suspense>
  );
}

function HomeLoading() {
  return (
    <main
      aria-busy="true"
      className="flex min-h-[100dvh] items-center justify-center bg-[#F8F7FC] text-[#191329] dark:bg-[#090714] dark:text-[#F5F3FF]"
    >
      <p className="text-sm opacity-70">Loading your conversations...</p>
    </main>
  );
}

async function AuthenticatedHome() {
  const cookieStore = await cookies();
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) redirect("/");

  let members: Member[] = [];
  let membersError: string | null = null;

  const getMembers = async (userId: string): Promise<Member[]> => {
    try {
      const { data, error: queryError } = await supabase.rpc("getMembers", {
        p_user_id: userId,
      });

      if (queryError) throw queryError;
      return parseMembers(data ?? []);
    } catch (rpcError) {
      console.error(
        "Failed to load members with getMembers; trying links and profiles:",
        rpcError
      );
    }

    const { data: linkData, error: linksError } = await supabase
      .from("links")
      .select("link_user_id")
      .eq("user_id", userId);

    if (linksError) {
      console.error("Failed to load linked user IDs:", linksError);
      throw linksError;
    }

    const linkedUserIds = parseLinkedUserIds(linkData ?? []);
    if (linkedUserIds.length === 0) return [];

    const { data: profileData, error: profilesError } = await supabase
      .from("profiles")
      .select("id, user_id, email, phone_number, full_name, created_at, updated_at")
      .in("user_id", linkedUserIds);

    if (profilesError) {
      console.error("Failed to load linked profiles:", profilesError);
      throw profilesError;
    }

    return parseMembers(profileData ?? []);
  };

  try {
    members = await getMembers(user.id);
  } catch {
    membersError = "We couldn’t load your linked members. Please try again.";
  }

  const metadataName = user.user_metadata?.full_name;
  const currentUser: ChatUser = {
    id: user.id,
    name:
      typeof metadataName === "string" && metadataName.trim()
        ? metadataName.trim()
        : user.email ?? "You",
  };
  const initialTheme: ChatTheme =
    cookieStore.get("servenext-theme")?.value === "dark"
      ? "dark"
      : "light";

  return (
    <ChatHomePage
      authenticatedUserId={user.id}
      currentUser={currentUser}
      members={members}
      membersError={membersError}
      initialTheme={initialTheme}
    />
  );
}
