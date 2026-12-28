import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "记账系统",
  description: "可注册、可登录的在线个人记账系统",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
