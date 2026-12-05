"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Eye, EyeOff, LockKeyhole, MessageCircle } from "lucide-react";
import { supabase } from "@/lib/supabase-client.js";

type AuthMode = "sign-in" | "sign-up";

function getSafeReturnPath(search: string): string {
  const requestedPath = new URLSearchParams(search).get("next");

  if (
    !requestedPath ||
    !requestedPath.startsWith("/") ||
    requestedPath.startsWith("//") ||
    requestedPath.includes("\\")
  ) {
    return "/home";
  }

  const destination = new URL(requestedPath, window.location.origin);
  if (destination.origin !== window.location.origin) return "/home";

  return `${destination.pathname}${destination.search}${destination.hash}`;
}

export default function RegisterPage() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("sign-in");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [returnTo, setReturnTo] = useState("/home");

  useEffect(() => {
    const destination = getSafeReturnPath(window.location.search);
    setReturnTo(destination);

    let active = true;
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN") router.replace(destination);
    });

    void supabase.auth.getSession().then(({ data: sessionData, error }) => {
      if (!active) return;
      if (error) {
        setIsError(true);
        setMessage("We couldn’t verify your session. Please try again.");
      } else if (sessionData.session) {
        router.replace(destination);
      }
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, [router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    setIsError(false);

    try {
      if (mode === "sign-in") {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        router.replace(returnTo);
        return;
      }

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: fullName.trim() },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(returnTo)}`,
        },
      });
      if (error) throw error;

      if (data.session) {
        router.replace(returnTo);
        return;
      }

      setMessage("Check your email for a link to finish creating your account.");
    } catch (error) {
      setIsError(true);
      setMessage(
        error instanceof Error
          ? error.message
          : "We couldn’t complete that request. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleSignIn() {
    setLoading(true);
    setGoogleLoading(true);
    setMessage("");
    setIsError(false);

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(returnTo)}`,
        },
      });
      if (error) throw error;
    } catch (error) {
      setIsError(true);
      setMessage(
        error instanceof Error
          ? error.message
          : "We couldn’t sign in with Google. Please try again."
      );
    } finally {
      setLoading(false);
      setGoogleLoading(false);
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
          <span className="auth-eyebrow">YOUR SPACE, YOUR PEOPLE</span>
          <h1 id="auth-title">
            {mode === "sign-in" ? "Welcome back" : "Create your account"}
          </h1>
          <p>
            {mode === "sign-in"
              ? "Sign in to pick up where you left off."
              : "A few details and you’re ready to get started."}
          </p>
        </div>

        <div className="auth-tabs">
          <button
            className={mode === "sign-in" ? "auth-tab is-active" : "auth-tab"}
            onClick={() => {
              setMode("sign-in");
              setMessage("");
            }}
            type="button"
          >
            Sign in
          </button>
          <button
            className={mode === "sign-up" ? "auth-tab is-active" : "auth-tab"}
            onClick={() => {
              setMode("sign-up");
              setMessage("");
            }}
            type="button"
          >
            Create account
          </button>
        </div>

        <div className="auth-social">
          <button
            className="auth-google-button"
            disabled={loading}
            onClick={handleGoogleSignIn}
            type="button"
          >
            {googleLoading ? (
              <span aria-hidden="true" className="auth-spinner" />
            ) : (
              <svg aria-hidden="true" height="18" viewBox="0 0 48 48" width="18">
                <path
                  d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11c-.5 2.5-2 4.6-4.2 6v5h6.8c4-3.7 6-9.1 6-14.7z"
                  fill="#4285F4"
                />
                <path
                  d="M24 44c5.4 0 10-1.8 13.3-4.8l-6.8-5.3c-1.8 1.2-4 1.9-6.5 1.9-5 0-9.2-3.4-10.7-8H6.3v5.5C9.6 39.6 16.3 44 24 44z"
                  fill="#34A853"
                />
                <path
                  d="M13.3 27.8c-.4-1.2-.7-2.5-.7-3.8s.3-2.6.7-3.8v-5.5H6.3C4.8 17.6 4 20.7 4 24s.8 6.4 2.3 9.3l7-5.5z"
                  fill="#FBBC05"
                />
                <path
                  d="M24 12.4c2.9 0 5.4 1 7.4 2.9l5.8-5.8C33.9 6.3 29.4 4 24 4 16.3 4 9.6 8.4 6.3 14.7l7 5.5c1.5-4.5 5.7-7.8 10.7-7.8z"
                  fill="#EA4335"
                />
              </svg>
            )}
            {googleLoading ? "Connecting to Google..." : "Continue with Google"}
          </button>
          <div className="auth-divider">
            <span>or continue with email</span>
          </div>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === "sign-up" && (
            <label className="auth-field">
              <span>Name</span>
              <input
                autoComplete="name"
                maxLength={100}
                onChange={(event) => setFullName(event.target.value)}
                placeholder="Your name"
                required
                value={fullName}
              />
            </label>
          )}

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

          <label className="auth-field">
            <span>Password</span>
            <span className="auth-password-wrap">
              <input
                autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
                minLength={8}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="At least 8 characters"
                required
                type={showPassword ? "text" : "password"}
                value={password}
              />
              <button
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="auth-password-toggle"
                onClick={() => setShowPassword((visible) => !visible)}
                type="button"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </span>
          </label>

          {mode === "sign-in" && (
            <div className="auth-forgot-row">
              <Link href="/forgetpassword">Forgot password?</Link>
            </div>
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
                {mode === "sign-in" ? "Signing in..." : "Creating account..."}
              </>
            ) : (
              <>
                {mode === "sign-in" ? "Sign in" : "Create account"}
                <ArrowRight aria-hidden="true" size={18} />
              </>
            )}
          </button>
        </form>

        <p className="auth-security">
          <LockKeyhole aria-hidden="true" size={15} />
          Your account is protected with secure authentication.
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
        .auth-page {
          min-height: 100svh;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 22px;
          padding: 36px 20px 20px;
          background:
            radial-gradient(ellipse at 50% 0%, color-mix(in srgb, var(--auth-primary) 12%, transparent), transparent 52%),
            var(--auth-page);
          color: var(--auth-text);
          font-family: inherit;
        }
        .auth-card {
          width: min(100%, 440px);
          padding: 38px;
          border: 1px solid var(--auth-border);
          border-radius: 24px;
          background: var(--auth-surface);
          box-shadow: 0 24px 70px rgb(34 20 66 / 8%);
        }
        html[data-theme="dark"] .auth-card {
          box-shadow: 0 24px 70px rgb(0 0 0 / 22%);
        }
        .auth-brand {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          color: var(--auth-text);
          font-size: 17px;
          font-weight: 750;
          letter-spacing: -0.035em;
          text-decoration: none;
        }
        .auth-brand-icon {
          display: grid;
          width: 36px;
          height: 36px;
          place-items: center;
          border-radius: 12px;
          background: var(--auth-soft);
          color: var(--auth-primary);
        }
        .auth-heading {
          margin: 34px 0 24px;
        }
        .auth-eyebrow {
          color: var(--auth-primary);
          font-size: 10px;
          font-weight: 750;
          letter-spacing: 0.13em;
        }
        .auth-heading h1 {
          margin: 9px 0 7px;
          font-size: clamp(26px, 6vw, 32px);
          font-weight: 730;
          letter-spacing: -0.045em;
          line-height: 1.15;
        }
        .auth-heading p {
          margin: 0;
          color: var(--auth-muted);
          font-size: 14px;
          line-height: 1.6;
        }
        .auth-tabs {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 4px;
          padding: 4px;
          border-radius: 13px;
          background: var(--auth-soft);
        }
        .auth-tab {
          min-height: 40px;
          border: 0;
          border-radius: 10px;
          background: transparent;
          color: var(--auth-muted);
          cursor: pointer;
          font: inherit;
          font-size: 13px;
          font-weight: 650;
          transition: background 150ms ease, color 150ms ease, box-shadow 150ms ease;
        }
        .auth-tab.is-active {
          background: var(--auth-surface);
          color: var(--auth-text);
          box-shadow: 0 1px 5px rgb(28 17 51 / 10%);
        }
        .auth-social {
          display: grid;
          gap: 17px;
          margin-top: 20px;
        }
        .auth-google-button {
          display: flex;
          width: 100%;
          min-height: 48px;
          align-items: center;
          justify-content: center;
          gap: 10px;
          border: 1px solid var(--auth-border);
          border-radius: 12px;
          background: var(--auth-surface);
          color: var(--auth-text);
          cursor: pointer;
          font: inherit;
          font-size: 13px;
          font-weight: 650;
          transition: background 150ms ease, border-color 150ms ease, opacity 150ms ease;
        }
        .auth-google-button:not(:disabled):hover {
          border-color: var(--auth-primary);
          background: var(--auth-soft);
        }
        .auth-google-button:disabled {
          cursor: wait;
          opacity: 0.7;
        }
        .auth-divider {
          display: flex;
          align-items: center;
          gap: 12px;
          color: var(--auth-muted);
          font-size: 11px;
        }
        .auth-divider::before,
        .auth-divider::after {
          height: 1px;
          flex: 1;
          background: var(--auth-border);
          content: "";
        }
        .auth-form {
          display: grid;
          gap: 17px;
          margin-top: 0;
        }
        .auth-field {
          display: grid;
          gap: 8px;
          color: var(--auth-text);
          font-size: 12px;
          font-weight: 650;
        }
        .auth-field input {
          width: 100%;
          min-height: 48px;
          box-sizing: border-box;
          border: 1px solid var(--auth-border);
          border-radius: 12px;
          outline: 0;
          background: var(--auth-surface);
          color: var(--auth-text);
          padding: 0 14px;
          font: inherit;
          font-size: 14px;
          font-weight: 450;
          transition: border-color 150ms ease, box-shadow 150ms ease;
        }
        .auth-field input::placeholder {
          color: var(--auth-muted);
          opacity: 0.75;
        }
        .auth-field input:focus {
          border-color: var(--auth-primary);
          box-shadow: 0 0 0 3px color-mix(in srgb, var(--auth-primary) 18%, transparent);
        }
        .auth-password-wrap {
          position: relative;
          display: block;
        }
        .auth-password-wrap input {
          padding-right: 48px;
        }
        .auth-password-toggle {
          position: absolute;
          top: 50%;
          right: 9px;
          display: grid;
          width: 34px;
          height: 34px;
          place-items: center;
          transform: translateY(-50%);
          border: 0;
          border-radius: 8px;
          background: transparent;
          color: var(--auth-muted);
          cursor: pointer;
        }
        .auth-password-toggle:hover {
          background: var(--auth-soft);
          color: var(--auth-text);
        }
        .auth-forgot-row {
          display: flex;
          justify-content: flex-end;
          margin-top: -6px;
        }
        .auth-forgot-row a,
        .auth-back-link {
          color: var(--auth-primary);
          font-size: 12px;
          font-weight: 650;
          text-decoration: none;
        }
        .auth-forgot-row a:hover,
        .auth-back-link:hover {
          text-decoration: underline;
        }
        .auth-message {
          margin: 0;
          border: 1px solid var(--auth-border);
          border-radius: 10px;
          background: var(--auth-soft);
          color: var(--auth-text);
          padding: 11px 12px;
          font-size: 12px;
          line-height: 1.5;
        }
        .auth-message.is-error {
          border-color: color-mix(in srgb, var(--auth-danger) 30%, var(--auth-border));
          background: var(--auth-danger-soft);
          color: var(--auth-danger);
        }
        .auth-submit {
          display: flex;
          min-height: 50px;
          align-items: center;
          justify-content: center;
          gap: 9px;
          border: 0;
          border-radius: 12px;
          background: var(--auth-primary);
          color: #fff;
          cursor: pointer;
          font: inherit;
          font-size: 14px;
          font-weight: 700;
          transition: background 150ms ease, transform 150ms ease, opacity 150ms ease;
        }
        html[data-theme="dark"] .auth-submit {
          color: #1b1530;
        }
        .auth-submit:not(:disabled):hover {
          background: var(--auth-primary-hover);
          transform: translateY(-1px);
        }
        .auth-submit:disabled {
          cursor: wait;
          opacity: 0.75;
        }
        .auth-spinner {
          width: 15px;
          height: 15px;
          border: 2px solid currentColor;
          border-right-color: transparent;
          border-radius: 50%;
          animation: auth-spin 700ms linear infinite;
        }
        @keyframes auth-spin {
          to { transform: rotate(360deg); }
        }
        .auth-security {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          margin: 23px 0 0;
          color: var(--auth-muted);
          font-size: 11px;
          text-align: center;
        }
        .auth-footer {
          margin: 0;
          color: var(--auth-muted);
          font-size: 12px;
        }
        .auth-back-link {
          display: inline-block;
          margin-top: 18px;
        }
        @media (max-width: 480px) {
          .auth-page {
            justify-content: flex-start;
            padding: 28px 14px 18px;
          }
          .auth-card {
            margin-top: 6vh;
            padding: 28px 22px;
            border-radius: 20px;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .auth-tab, .auth-field input, .auth-submit, .auth-google-button {
            transition: none;
          }
          .auth-spinner {
            animation-duration: 1.5s;
          }
        }
      `}</style>
    </main>
  );
}
