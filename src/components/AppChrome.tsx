"use client";

import { usePathname } from "next/navigation";
import { Sidebar } from "@/components/Sidebar";

export function AppChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const bare =
    pathname === "/login" ||
    (pathname != null && pathname.startsWith("/auth"));
  const showSidebar = pathname != null && !bare;

  return (
    <div className="flex min-h-screen">
      {showSidebar && <Sidebar />}
      <main className="flex-1 overflow-x-hidden">{children}</main>
    </div>
  );
}
