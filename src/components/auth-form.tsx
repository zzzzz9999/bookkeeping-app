"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const id = useId();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ username: "", password: "" });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const res = await fetch(`/api/auth/${mode}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });

    const body = await res.json().catch(() => ({}));
    setLoading(false);

    if (!res.ok) {
      setError(body.error || "操作失败");
      return;
    }

    router.push("/");
    router.refresh();
  };

  return (
    <form onSubmit={submit} className="card auth-card">
      <div className="flex flex-col gap-2">
        <h1 className="text-xl font-semibold text-text">{mode === "login" ? "登录" : "注册"}</h1>
        <p className="text-sm text-text-secondary">
          {mode === "login"
            ? "登录后查看你自己的账本。"
            : "创建一个账号开始记账，账号和密码都至少 6 位。"}
        </p>
      </div>

      <div className="flex flex-col gap-4">
        <div className="field">
          <label className="field-label" htmlFor={`${id}-username`}>
            账号
          </label>
          <input
            id={`${id}-username`}
            name="username"
            className="input"
            placeholder="至少 6 位"
            autoComplete="username"
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
          />
        </div>
        <div className="field">
          <label className="field-label" htmlFor={`${id}-password`}>
            密码
          </label>
          <input
            id={`${id}-password`}
            name="password"
            className="input"
            placeholder="至少 6 位"
            type="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
        </div>
      </div>

      {error && (
        <p className="alert-error" role="alert">
          {error}
        </p>
      )}

      <button className="btn btn-primary btn-lg w-full" disabled={loading}>
        {loading ? "处理中..." : mode === "login" ? "登录" : "注册"}
      </button>
    </form>
  );
}
