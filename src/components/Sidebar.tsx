"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { SignOutButton } from "@/components/SignOutButton";
import { hasPermission, ROLE_LABELS, type AppRole } from "@/lib/auth/roles";

const mainLinks = [
  { href: "/", label: "Dashboard", icon: "M3 12l9-9 9 9M5 10v10h14V10", writeOnly: false },
  { href: "/deceased", label: "Register", icon: "M4 6h16M4 12h16M4 18h16", writeOnly: false },
  {
    href: "/deceased/new",
    label: "Capture New",
    icon: "M12 4v16m8-8H4",
    writeOnly: true,
  },
  {
    href: "/book-out",
    label: "Book Out",
    icon: "M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1",
    writeOnly: false,
  },
  {
    href: "/paid",
    label: "Paid Status",
    icon: "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z",
    writeOnly: false,
  },
  {
    href: "/movements",
    label: "Movements",
    icon: "M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4",
    writeOnly: false,
  },
  {
    href: "/fridge",
    label: "Fridge Checks",
    icon: "M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4",
    writeOnly: false,
  },
  {
    href: "/transfers",
    label: "Transfers",
    icon: "M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15",
    writeOnly: false,
  },
  {
    href: "/invoices",
    label: "Invoices",
    icon: "M9 14l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z",
    writeOnly: false,
  },
  {
    href: "/reports",
    label: "Reports",
    icon: "M9 17v-6h6v6M5 3h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2z",
    writeOnly: false,
  },
];

const policyLinks = [
  { href: "/policies", label: "Members & Policies", writeOnly: false },
  { href: "/policies/new", label: "New Application", writeOnly: true },
  { href: "/policies/search", label: "Search Member", writeOnly: false },
  { href: "/policies/phone-list", label: "Main Members Phone List", writeOnly: false },
  { href: "/policies/receipts", label: "Receipts & Payments", writeOnly: false },
  { href: "/policies/reports", label: "Policy Reports", writeOnly: false },
];

type SettingsLink = {
  href: string;
  label: string;
  /** superuser only */
  usersOnly?: boolean;
  /** owner + superuser */
  manageOnly?: boolean;
};

const settingsLinks: SettingsLink[] = [
  { href: "/settings/users", label: "User Administration", usersOnly: true },
  { href: "/settings/premiums", label: "Category & Premiums", manageOnly: true },
  { href: "/settings/agents", label: "Agents", manageOnly: true },
  { href: "/settings/undertakers", label: "Undertakers", manageOnly: true },
  { href: "/settings/collect-places", label: "Collect Places", manageOnly: true },
  { href: "/settings/clients", label: "Clients", manageOnly: true },
  { href: "/settings/account", label: "My Account" },
];

function isNavActive(pathname: string | null, href: string): boolean {
  if (pathname == null) return false;
  if (href === "/") return pathname === "/";
  if (href === "/deceased/new") return pathname === "/deceased/new";
  if (href === "/deceased") {
    return pathname === "/deceased" || /^\/deceased\/\d+/.test(pathname);
  }
  if (href === "/book-out") {
    return pathname === "/book-out" || /^\/book-out\/\d+/.test(pathname);
  }
  if (href === "/invoices") {
    return pathname === "/invoices" || pathname.startsWith("/invoices/");
  }
  if (href === "/fridge") {
    return pathname === "/fridge" || pathname.startsWith("/fridge/");
  }
  if (href === "/policies/new") {
    return pathname === "/policies/new";
  }
  if (href === "/policies/search") {
    return pathname === "/policies/search" || pathname.startsWith("/policies/search/");
  }
  if (href === "/policies/phone-list") {
    return pathname === "/policies/phone-list" || pathname.startsWith("/policies/phone-list/");
  }
  if (href === "/policies/receipts") {
    return pathname === "/policies/receipts" || pathname.startsWith("/policies/receipts/");
  }
  if (href === "/policies/reports") {
    return pathname === "/policies/reports" || pathname.startsWith("/policies/reports/");
  }
  if (href === "/policies") {
    return pathname === "/policies" || /^\/policies\/\d+/.test(pathname);
  }
  if (href.startsWith("/settings/")) {
    return pathname === href || pathname.startsWith(`${href}/`);
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Sidebar({ role }: { role: AppRole | null }) {
  const pathname = usePathname();
  const canWrite = role ? hasPermission(role, "write") : false;
  const canManageSettings = role ? hasPermission(role, "manageSettings") : false;
  const canManageUsers = role ? hasPermission(role, "manageUsers") : false;

  const visibleMain = mainLinks.filter((l) => !l.writeOnly || canWrite);
  const visiblePolicy = policyLinks.filter((l) => !l.writeOnly || canWrite);
  const visibleSettings = settingsLinks.filter((link) => {
    if (link.usersOnly) return canManageUsers;
    if (link.manageOnly) return canManageSettings;
    return true;
  });

  return (
    <aside className="no-print flex h-full w-64 shrink-0 flex-col overflow-hidden border-r border-brand-200 bg-white">
      <div className="border-b border-brand-100 bg-gradient-to-b from-stone-50 to-white px-4 py-5">
        <Link href="/" className="block">
          <Image
            src="/logo.png"
            alt="Sweet Victory Funeral Services"
            width={220}
            height={120}
            className="h-auto w-full object-contain"
            priority
          />
        </Link>
      </div>

      <nav className="mt-3 flex flex-1 flex-col gap-1 overflow-y-auto px-3">
        {visibleMain.map((link) => {
          const active = isNavActive(pathname, link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-accent-500 text-white shadow-sm"
                  : "text-brand-700 hover:bg-brand-50 hover:text-accent-600",
              )}
            >
              <svg
                className="h-5 w-5 shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.8}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d={link.icon} />
              </svg>
              {link.label}
            </Link>
          );
        })}

        <div className="mt-4 px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-brand-400">
          Policies
        </div>
        {visiblePolicy.map((link) => {
          const active = isNavActive(pathname, link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-accent-500 text-white"
                  : "text-brand-600 hover:bg-brand-50 hover:text-accent-600",
              )}
            >
              {link.label}
            </Link>
          );
        })}

        {visibleSettings.length > 0 && (
          <>
            <div className="mt-4 px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-brand-400">
              Settings
            </div>
            {visibleSettings.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-accent-500 text-white"
                      : "text-brand-600 hover:bg-brand-50 hover:text-accent-600",
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </>
        )}
      </nav>

      <div className="border-t border-brand-100 bg-stone-900 px-4 py-4 text-xs text-stone-300">
        <div className="font-semibold text-white">Mortuary Register</div>
        {role && (
          <div className="mt-1 text-stone-400">{ROLE_LABELS[role]}</div>
        )}
        <div className="mt-2 space-y-1 leading-relaxed">
          <div>22 Electron Rd, Blackheath</div>
          <div>Cape Town, 7581</div>
          <div className="pt-1 text-stone-400">083 809 8525</div>
        </div>
        <SignOutButton />
      </div>
    </aside>
  );
}
