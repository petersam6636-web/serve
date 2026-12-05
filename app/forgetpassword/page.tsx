"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, LockKeyhole, MessageCircle } from "lucide-react";
import { supabase } from "@/lib/supabase-client.js";

export default function ForgetPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [canReset, setCanReset] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  useEffect(() => {
    let active = true;
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (active && event === "PASSWORD_RECOVERY" && session) setCanReset(true);
    });

    void supabase.auth.getSession().then(({ data: sessionData }) => {
      if (active && sessionData.session) setCanReset(true);
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  async function handleRequestReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    setIsError(false);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/forgetpassword`,
      });
      if (error) throw error;
      setMessage("If an account exists for that email, a password reset link is on its way.");
    } catch (error) {
      setIsError(true);
      setMessage(
        error instanceof Error
          ? error.message
          : "We couldn’t send the reset link. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleUpdatePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setIsError(false);
    if (password !== confirmPassword) {
      setIsError(true);
      setMessage("Those passwords don’t match.");
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setMessage("Your password has been updated. Taking you to sign in...");
      window.setTimeout(() => router.replace("/"), 900);
    } catch (error) {
      setIsError(true);
      setMessage(
        error instanceof Error
          ? error.message
          : "We couldn’t update your password. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <section aria-labelledby="auth-title" className="auth-card">
        <Link aria-label="ServeNext home" className="auth-brand" href="/">
          <span className="auth-brand-icon"><MessageCircle size={21} /></span>
          <span>ServeNext</span>
        </Link>
        <div className="auth-heading">
          <span className="auth-eyebrow">ACCOUNT RECOVERY</span>
          <h1 id="auth-title">{canReset ? "Choose a new password" : "Forgot your password?"}</h1>
          <p>
            {canReset
              ? "Create a new password to secure your account."
              : "Enter your email and we’ll send you a secure reset link."}
          </p>
        </div>

        <form
          className="auth-form"
          onSubmit={canReset ? handleUpdatePassword : handleRequestReset}
        >
          {!canReset ? (
            <label className="auth-field">
              <span>Email address</span>
              <input
                autoComplete="email"
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                required
                type="email"
                value={email}
              />
            </label>
          ) : (
            <>
              <label className="auth-field">
                <span>New password</span>
                <input
                  autoComplete="new-password"
                  minLength={8}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="At least 8 characters"
                  required
                  type="password"
                  value={password}
                />
              </label>
              <label className="auth-field">
                <span>Confirm new password</span>
                <input
                  autoComplete="new-password"
                  minLength={8}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="Enter your new password again"
                  required
                  type="password"
                  value={confirmPassword}
                />
              </label>
            </>
          )}

          {message && (
            <p
              aria-live="polite"
              className={isError ? "auth-message is-error" : "auth-message"}
              role={isError ? "alert" : "status"}
            >
              {message}
            </p>
          )}

          <button className="auth-submit" disabled={loading} type="submit">
            {loading ? (
              <>
                <span aria-hidden="true" className="auth-spinner" />
                {canReset ? "Updating password..." : "Sending link..."}
              </>
            ) : (
              <>
                {canReset ? "Update password" : "Send reset link"}
                <ArrowRight aria-hidden="true" size={18} />
              </>
            )}
          </button>
        </form>

        <Link className="auth-back-link" href="/">
          Back to sign in
        </Link>
        <p className="auth-security">
          <LockKeyhole aria-hidden="true" size={15} />
          Password reset links are sent securely by Supabase.
        </p>
      </section>
      <p className="auth-footer">A little more connected, every day.</p>
      <style jsx global>{`
        :root {
          --auth-primary: #7c3aed;
          --auth-primary-hover: #6d28d9;
          --auth-page: #f8f7fc;
          --auth-surface: #ffffff;
          --auth-soft: #f1edfa;
          --auth-text: #191329;
          --auth-muted: #706b80;
          --auth-border: #e8e2f0;
          --auth-danger: #b42335;
          --auth-danger-soft: #fff1f2;
        }
        html[data-theme="dark"] {
          --auth-primary: #a78bfa;
          --auth-primary-hover: #c4b5fd;
          --auth-page: #090714;
          --auth-surface: #151225;
          --auth-soft: #201a35;
          --auth-text: #f5f3ff;
          --auth-muted: #aaa3bb;
          --auth-border: #302844;
          --auth-danger: #fca5a5;
          --auth-danger-soft: #321a29;
        }
        .auth-page { min-height:100svh; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:22px; padding:36px 20px 20px; background:radial-gradient(ellipse at 50% 0%, color-mix(in srgb, var(--auth-primary) 12%, transparent), transparent 52%),var(--auth-page); color:var(--auth-text); font-family:inherit; }
        .auth-card { width:min(100%,440px); padding:38px; border:1px solid var(--auth-border); border-radius:24px; background:var(--auth-surface); box-shadow:0 24px 70px rgb(34 20 66 / 8%); }
        html[data-theme="dark"] .auth-card { box-shadow:0 24px 70px rgb(0 0 0 / 22%); }
        .auth-brand { display:inline-flex; align-items:center; gap:10px; color:var(--auth-text); font-size:17px; font-weight:750; letter-spacing:-.035em; text-decoration:none; }
        .auth-brand-icon { display:grid; width:36px; height:36px; place-items:center; border-radius:12px; background:var(--auth-soft); color:var(--auth-primary); }
        .auth-heading { margin:34px 0 24px; }
        .auth-eyebrow { color:var(--auth-primary); font-size:10px; font-weight:750; letter-spacing:.13em; }
        .auth-heading h1 { margin:9px 0 7px; font-size:clamp(26px,6vw,32px); font-weight:730; letter-spacing:-.045em; line-height:1.15; }
        .auth-heading p { margin:0; color:var(--auth-muted); font-size:14px; line-height:1.6; }
        .auth-form { display:grid; gap:17px; margin-top:23px; }
        .auth-field { display:grid; gap:8px; color:var(--auth-text); font-size:12px; font-weight:650; }
        .auth-field input { width:100%; min-height:48px; box-sizing:border-box; border:1px solid var(--auth-border); border-radius:12px; outline:0; background:var(--auth-surface); color:var(--auth-text); padding:0 14px; font:inherit; font-size:14px; font-weight:450; }
        .auth-field input::placeholder { color:var(--auth-muted); opacity:.75; }
        .auth-field input:focus { border-color:var(--auth-primary); box-shadow:0 0 0 3px color-mix(in srgb,var(--auth-primary) 18%,transparent); }
        .auth-message { margin:0; border:1px solid var(--auth-border); border-radius:10px; background:var(--auth-soft); color:var(--auth-text); padding:11px 12px; font-size:12px; line-height:1.5; }
        .auth-message.is-error { border-color:color-mix(in srgb,var(--auth-danger) 30%,var(--auth-border)); background:var(--auth-danger-soft); color:var(--auth-danger); }
        .auth-submit { display:flex; min-height:50px; align-items:center; justify-content:center; gap:9px; border:0; border-radius:12px; background:var(--auth-primary); color:#fff; cursor:pointer; font:inherit; font-size:14px; font-weight:700; transition:background 150ms ease,transform 150ms ease,opacity 150ms ease; }
        html[data-theme="dark"] .auth-submit { color:#1b1530; }
        .auth-submit:not(:disabled):hover { background:var(--auth-primary-hover); transform:translateY(-1px); }
        .auth-submit:disabled { cursor:wait; opacity:.75; }
        .auth-spinner { width:15px; height:15px; border:2px solid currentColor; border-right-color:transparent; border-radius:50%; animation:auth-spin 700ms linear infinite; }
        @keyframes auth-spin { to { transform:rotate(360deg); } }
        .auth-security { display:flex; align-items:center; justify-content:center; gap:7px; margin:23px 0 0; color:var(--auth-muted); font-size:11px; text-align:center; }
        .auth-footer { margin:0; color:var(--auth-muted); font-size:12px; }
        .auth-back-link { display:inline-block; margin-top:18px; color:var(--auth-primary); font-size:12px; font-weight:650; text-decoration:none; }
        .auth-back-link:hover { text-decoration:underline; }
        @media(max-width:480px) { .auth-page { justify-content:flex-start; padding:28px 14px 18px; } .auth-card { margin-top:6vh; padding:28px 22px; border-radius:20px; } }
        @media(prefers-reduced-motion:reduce) { .auth-submit { transition:none; } .auth-spinner { animation-duration:1.5s; } }
      `}</style>
    </main>
  );
}
