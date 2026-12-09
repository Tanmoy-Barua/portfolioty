"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export function LoginForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    const response = await fetch("/api/cms/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password })
    });
    const data = (await response.json()) as { error?: string };
    setPending(false);
    if (!response.ok) {
      setError(data.error || "Could not sign in.");
      return;
    }
    router.refresh();
  }

  return (
    <main className="cms cms-login">
      <form className="cms-card" onSubmit={submit}>
        <img className="cms-logo" src="/assets/tb-logo.png" alt="" />
        <h1>Content studio</h1>
        <p>Edit the portfolio. The public design stays the same.</p>
        <label className="cms-field">
          <span>Password</span>
          <input type="password" value={password} autoComplete="current-password" onChange={(event) => setPassword(event.target.value)} />
        </label>
        {error ? <p className="cms-status error">{error}</p> : null}
        <div className="cms-actions">
          <button className="primary" type="submit" disabled={pending || !password}>{pending ? "Checking…" : "Enter"}</button>
        </div>
      </form>
    </main>
  );
}
