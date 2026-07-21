"use client";

import { usePathname } from "next/navigation";
import { Sidebar } from "@/components/Sidebar";
import { PrintPreviewProvider } from "@/components/PrintPreview";
import type { AppRole } from "@/lib/auth/roles";

export function AppChrome({
  children,
  role,
}: {
  children: React.ReactNode;
  role: AppRole | null;
}) {
  const pathname = usePathname();
  const bare =
    pathname === "/login" ||
    (pathname != null && pathname.startsWith("/auth"));
  const showSidebar = pathname != null && !bare;

  return (
    <PrintPreviewProvider>
      <div className="flex h-screen overflow-hidden">
        {showSidebar && <Sidebar role={role} />}
        <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto overflow-x-hidden">
          {children}
        </main>
      </div>
    </PrintPreviewProvider>
  );
}
