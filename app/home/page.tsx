import { Suspense } from "react";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getMembers } from "@/lib/getMembers";
import ChatHomePage from "./HomePage";
import type { ChatTheme, ChatUser } from "./chat.types";

function getErrorMessage(error: unknown): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }

  return String(error);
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

  let members: Awaited<ReturnType<typeof getMembers>>["members"] = [];
  let groups: Awaited<ReturnType<typeof getMembers>>["groups"] = [];
  let membersError: string | null = null;

  try {
    const result = await getMembers(user.id);
    members = result.members;
    groups = result.groups;
  } catch (memberError) {
    console.error("Failed to load members and groups:", memberError);
    membersError = getErrorMessage(memberError);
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
      groups={groups}
      membersError={membersError}
      initialTheme={initialTheme}
    />
  );
}
