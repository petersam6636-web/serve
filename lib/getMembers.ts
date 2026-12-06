import { createSupabaseServerClient } from "@/lib/supabase-server";
import type {
  ConversationGroup,
  GetMembersResult,
  Member,
} from "@/types";

const GROUP_LOGO_BUCKET = "attachments";
const SIGNED_URL_TTL_SECONDS = 60 * 60;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isMember(value: unknown): value is Member {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.user_id === "string" &&
    (typeof value.email === "string" || value.email === null) &&
    (typeof value.full_name === "string" || value.full_name === null) &&
    (value.phone_number === undefined ||
      typeof value.phone_number === "string" ||
      value.phone_number === null)
  );
}

function isConversationGroup(value: unknown): value is ConversationGroup {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    typeof value.created_by === "string" &&
    (value.description === undefined ||
      typeof value.description === "string" ||
      value.description === null) &&
    (value.group_logo === undefined ||
      typeof value.group_logo === "string" ||
      value.group_logo === null) &&
    (value.created_at === undefined || typeof value.created_at === "string")
  );
}

function parseGetMembersResult(value: unknown): GetMembersResult {
  if (!isRecord(value) || !Array.isArray(value.members) || !Array.isArray(value.groups)) {
    throw new Error("The getMembers RPC returned an invalid response.");
  }

  if (!value.members.every(isMember) || !value.groups.every(isConversationGroup)) {
    throw new Error("The getMembers RPC returned invalid member or group data.");
  }

  return {
    members: value.members,
    groups: value.groups,
  };
}

export async function getMembers(userId: string): Promise<GetMembersResult> {
  if (!userId) throw new Error("User ID is required.");

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("getMembers", {
    p_user_id: userId,
  });

  if (error) {
    console.error("Get members error:", error);
    throw new Error(error.message);
  }

  if (data === null) {
    return { members: [], groups: [] };
  }

  const result = parseGetMembersResult(data);
  const groups = await Promise.all(
    result.groups.map(async (group) => {
      const path = group.group_logo;
      if (!path || /^https?:\/\//i.test(path)) return group;

      const { data: signedUrl, error: signedUrlError } = await supabase.storage
        .from(GROUP_LOGO_BUCKET)
        .createSignedUrl(path, SIGNED_URL_TTL_SECONDS);

      if (signedUrlError) {
        console.error("Could not create a group logo URL:", signedUrlError);
        throw new Error(`Could not load the logo for "${group.name}".`);
      }

      return { ...group, group_logo: signedUrl.signedUrl };
    })
  );

  return { ...result, groups };
}
