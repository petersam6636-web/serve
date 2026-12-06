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

function describeShape(value: unknown): string {
  if (Array.isArray(value)) return `an array with ${value.length} item(s)`;
  if (isRecord(value)) {
    return `an object with keys: ${Object.keys(value).join(", ") || "(none)"}`;
  }
  if (value === null) return "null";
  return typeof value;
}

function parseGetMembersResult(value: unknown): GetMembersResult {
  let response = value;
  if (Array.isArray(response)) {
    if (response.length === 0) return { members: [], groups: [] };
    if (response.length === 1) response = response[0];
  }

  if (!isRecord(response)) {
    throw new Error(
      `The getMembers RPC returned ${describeShape(response)}; expected an object with members and groups arrays.`
    );
  }

  if (!Array.isArray(response.members) || !Array.isArray(response.groups)) {
    throw new Error(
      `The getMembers RPC returned an invalid response (${describeShape(response)}); expected members and groups arrays.`
    );
  }

  const invalidMemberIndex = response.members.findIndex(
    (member) => !isMember(member)
  );
  if (invalidMemberIndex !== -1) {
    throw new Error(
      `The getMembers RPC returned invalid member data at members[${invalidMemberIndex}] (${describeShape(response.members[invalidMemberIndex])}).`
    );
  }

  const invalidGroupIndex = response.groups.findIndex(
    (group) => !isConversationGroup(group)
  );
  if (invalidGroupIndex !== -1) {
    throw new Error(
      `The getMembers RPC returned invalid group data at groups[${invalidGroupIndex}] (${describeShape(response.groups[invalidGroupIndex])}).`
    );
  }

  return {
    members: response.members,
    groups: response.groups,
  };
}

function getRpcErrorMessage(error: {
  message: string;
  details?: string;
  hint?: string;
  code?: string;
}): string {
  return [
    error.message,
    error.details,
    error.hint,
    error.code ? `Code: ${error.code}` : undefined,
  ]
    .filter((part): part is string => Boolean(part))
    .join(" ");
}

export async function getMembers(userId: string): Promise<GetMembersResult> {
  if (!userId) throw new Error("User ID is required.");

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("getMembers", {
    p_user_id: userId,
  });

  if (error) {
    console.error("Get members error:", error);
    throw new Error(getRpcErrorMessage(error));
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
        throw new Error(
          `Could not load the logo for "${group.name}": ${signedUrlError.message}`
        );
      }

      return { ...group, group_logo: signedUrl.signedUrl };
    })
  );

  return { ...result, groups };
}
