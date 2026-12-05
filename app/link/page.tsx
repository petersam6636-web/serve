import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase-server";

const userIdPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type LinkPageProps = {
  searchParams: Promise<{ id?: string | string[] }>;
};

function LinkResult({
  title,
  message,
}: {
  title: string;
  message: string;
}) {
  return (
    <main className="flex min-h-[100dvh] items-center justify-center bg-[#F8F7FC] px-5 text-[#191329] dark:bg-[#090714] dark:text-[#F5F3FF]">
      <section className="w-full max-w-md rounded-3xl border border-[#E8E2F0] bg-white p-8 text-center shadow-xl dark:border-[#302844] dark:bg-[#151225]">
        <h1 className="text-xl font-bold">{title}</h1>
        <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-[#AAA3BB]">
          {message}
        </p>
        <Link
          href="/home"
          className="mt-6 inline-flex rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
        >
          Go to chat
        </Link>
      </section>
    </main>
  );
}

export default function LinkPage({ searchParams }: LinkPageProps) {
  return (
    <Suspense
      fallback={
        <LinkResult
          title="Preparing your link"
          message="Please wait while we verify this member link."
        />
      }
    >
      <CompleteMemberLink searchParams={searchParams} />
    </Suspense>
  );
}

async function CompleteMemberLink({ searchParams }: LinkPageProps) {
  const params = await searchParams;
  const rawUserId = Array.isArray(params.id) ? params.id[0] : params.id;

  if (!rawUserId || !userIdPattern.test(rawUserId)) {
    return (
      <LinkResult
        title="Invalid member link"
        message="This link is invalid. Ask the account owner to share a new QR code."
      />
    );
  }

  const ownerId = rawUserId.toLowerCase();
  const returnPath = `/link?id=${encodeURIComponent(ownerId)}`;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect(`/?next=${encodeURIComponent(returnPath)}`);
  }

  if (user.id === ownerId) {
    return (
      <LinkResult
        title="This is your own link"
        message="Share your QR code with another person to add them to your members."
      />
    );
  }

  const { data: existingLinks, error: lookupError } = await supabase
    .from("links")
    .select("id")
    .eq("user_id", ownerId)
    .eq("link_user_id", user.id)
    .limit(1);

  if (lookupError) {
    console.error("Failed to check the member link:", lookupError);
    return (
      <LinkResult
        title="Could not link this account"
        message="We couldn’t verify this member link. Please try again later."
      />
    );
  }

  if (!existingLinks?.length) {
    const { error: insertError } = await supabase.from("links").insert({
      user_id: ownerId,
      link_user_id: user.id,
    });

    if (insertError) {
      console.error("Failed to create the member link:", insertError);
      if (insertError.code === "23505") {
        return (
          <LinkResult
            title="Already linked"
            message="You’re already connected with this account."
          />
        );
      }

      return (
        <LinkResult
          title="Could not link this account"
          message="We couldn’t create this member link. Please try again or contact support."
        />
      );
    }
  }

  return (
    <LinkResult
      title={existingLinks?.length ? "Already linked" : "Account linked"}
      message="You’re now connected with this account. It will appear in the account owner’s members list."
    />
  );
}
