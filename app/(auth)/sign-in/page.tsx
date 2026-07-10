"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, LogIn, AlertTriangle } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/Button";

const inputCls =
  "w-full h-10 px-3 text-sm bg-bg-base border border-border rounded-sm focus:outline-none focus:border-accent-active text-text-hi placeholder:text-text-lo/40 transition-colors";
const labelCls = "text-[10px] font-mono font-semibold tracking-widest uppercase text-text-lo";

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setError(error.message);
      setBusy(false);
      return;
    }
    router.replace("/");
    router.refresh();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full bg-bg-panel border border-border rounded-custom p-6 flex flex-col gap-4 shadow-active-glow-sm"
    >
      <div className="flex flex-col gap-1">
        <h1 className="font-sans font-bold text-lg text-text-hi">Operator Sign In</h1>
        <p className="text-xs text-text-lo">Access the dispatch console.</p>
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
        <div className="flex items-center justify-between">
          <label className={labelCls} htmlFor="password">
            Password
          </label>
          <Link
            href="/forgot-password"
            className="text-[10px] font-mono text-accent-active hover:underline"
          >
            Forgot?
          </Link>
        </div>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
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
            <Loader2 className="w-4 h-4 animate-spin" /> Signing in…
          </>
        ) : (
          <>
            <LogIn className="w-4 h-4" /> Sign In
          </>
        )}
      </Button>

      <p className="text-center text-[11px] text-text-lo">
        No account?{" "}
        <Link href="/sign-up" className="text-accent-active hover:underline font-semibold">
          Create one
        </Link>
      </p>
    </form>
  );
}
