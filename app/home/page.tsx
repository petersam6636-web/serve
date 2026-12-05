import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase-server";

export default async function HomePage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) redirect("/");

  return (
    <main className="min-h-screen bg-[var(--auth-page,#f8f7fc)] px-6 py-12 text-[var(--auth-text,#191329)]">
      <section className="mx-auto max-w-3xl rounded-3xl border border-[var(--auth-border,#e8e2f0)] bg-[var(--auth-surface,#fff)] p-8 shadow-sm">
        <p className="text-sm opacity-70">Signed in as</p>
        <h1 className="mt-2 text-2xl font-semibold">{user.email}</h1>
        <p className="mt-3 text-sm opacity-70">
          Your home page is ready. More features can be added here later.
        </p>
      </section>
      <style>{`
        html[data-theme="dark"] main { --auth-page:#090714; --auth-surface:#151225; --auth-text:#f5f3ff; --auth-border:#302844; }
        body { background:var(--auth-page,#f8f7fc); }
      `}</style>
    </main>
  );
}
