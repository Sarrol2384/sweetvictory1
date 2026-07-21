import type { Metadata } from "next";
import { cookies } from "next/headers";
import "./globals.css";
import { AppChrome } from "@/components/AppChrome";
import { getAppSession } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Sweet Victory Funeral Services — Mortuary Register",
  description: "Modern mortuary management for Sweet Victory Funeral Services",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // Skip Supabase round-trip when there is no session cookie (login / first visit).
  const cookieStore = await cookies();
  const hasAuthCookie = cookieStore.getAll().some((c) => c.name.includes("-auth-token"));
  const session = hasAuthCookie ? await getAppSession() : null;

  return (
    <html lang="en">
      <body className="min-h-screen">
        <AppChrome role={session?.role ?? null}>{children}</AppChrome>
      </body>
    </html>
  );
}
