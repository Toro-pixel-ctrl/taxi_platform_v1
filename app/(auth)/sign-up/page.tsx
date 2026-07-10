"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Loader2, UserPlus, AlertTriangle, MailCheck } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/Button";

const inputCls =
  "w-full h-10 px-3 text-sm bg-bg-base border border-border rounded-sm focus:outline-none focus:border-accent-active text-text-hi placeholder:text-text-lo/40 transition-colors";
const labelCls = "text-[10px] font-mono font-semibold tracking-widest uppercase text-text-lo";

export default function SignUpPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    setBusy(true);
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/confirm`,
      },
    });
    setBusy(false);

    if (error) {
      setError(error.message);
      return;
    }
    setSent(true);
  };

  if (sent) {
    return (
      <div className="w-full bg-bg-panel border border-border rounded-custom p-6 flex flex-col items-center gap-3 text-center shadow-active-glow-sm">
        <div className="w-11 h-11 rounded-custom bg-accent-available/10 border border-accent-available/30 flex items-center justify-center text-accent-available">
          <MailCheck className="w-5 h-5" />
        </div>
        <h1 className="font-sans font-bold text-lg text-text-hi">Check your email</h1>
        <p className="text-xs text-text-lo">
          We sent a confirmation link to <span className="text-text-hi font-semibold">{email}</span>.
          Click it to activate your operator account, then sign in.
        </p>
        <Link href="/sign-in" className="text-accent-active hover:underline font-semibold text-[11px] mt-1">
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full bg-bg-panel border border-border rounded-custom p-6 flex flex-col gap-4 shadow-active-glow-sm"
    >
      <div className="flex flex-col gap-1">
        <h1 className="font-sans font-bold text-lg text-text-hi">Create Operator Account</h1>
        <p className="text-xs text-text-lo">Register to access the dispatch console.</p>
      </div>

      <div className="flex flex-col gap-1.5">
        <label className={labelCls} htmlFor="email">
          Email
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="operator@fleetops.io"
          className={inputCls}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label className={labelCls} htmlFor="password">
          Password
        </label>
        <input
          id="password"
          type="password"
          autoComplete="new-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Min. 6 characters"
          className={inputCls}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label className={labelCls} htmlFor="confirm">
          Confirm Password
        </label>
        <input
          id="confirm"
          type="password"
          autoComplete="new-password"
          required
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          placeholder="••••••••"
          className={inputCls}
        />
      </div>

      {error && (
        <div className="flex items-center gap-1.5 p-2.5 rounded-sm border border-accent-critical/40 bg-accent-critical/5 text-accent-critical text-[11px] font-mono">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <Button type="submit" variant="primary" size="md" disabled={busy} className="gap-1.5 w-full">
        {busy ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" /> Creating…
          </>
        ) : (
          <>
            <UserPlus className="w-4 h-4" /> Sign Up
          </>
        )}
      </Button>

      <p className="text-center text-[11px] text-text-lo">
        Already registered?{" "}
        <Link href="/sign-in" className="text-accent-active hover:underline font-semibold">
          Sign in
        </Link>
      </p>
    </form>
  );
}
