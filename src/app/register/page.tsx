import Link from "next/link";
import { redirect } from "next/navigation";

import { AuthForm } from "@/components/auth-form";
import { getSession } from "@/lib/auth";

export default async function RegisterPage() {
  const session = await getSession();
  if (session?.userId) {
    redirect("/");
  }

  return (
    <main className="auth-page">
      <div className="auth-shell">
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="brand-mark brand-mark-lg" aria-hidden="true">
            账
          </span>
          <div className="flex flex-col gap-1">
            <p className="text-lg font-semibold text-text">记账系统</p>
            <p className="text-sm text-text-secondary">记录每一笔收支，看清每月流向</p>
          </div>
        </div>
        <AuthForm mode="register" />
        <p className="text-center text-sm text-text-secondary">
          已有账号？{" "}
          <Link className="link" href="/login">
            去登录
          </Link>
        </p>
      </div>
    </main>
  );
}
