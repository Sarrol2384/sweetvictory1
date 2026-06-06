import Link from "next/link";
import { getDashboardStats } from "@/lib/data";
import { StatCard, Card, CardHeader } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const stats = await getDashboardStats();

  return (
    <div className="mx-auto max-w-7xl px-6 py-8">
      <header className="mb-8 overflow-hidden rounded-2xl border border-brand-100 bg-white shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-6 bg-gradient-to-r from-stone-50 via-white to-stone-50 px-6 py-5">
          <div>
            <h1 className="font-serif text-3xl font-bold tracking-tight text-stone-900">
              Mortuary Dashboard
            </h1>
            <p className="mt-1 text-sm text-brand-500">
              {formatDate(new Date())} &middot; Operational overview
            </p>
          </div>
          <div className="flex gap-3">
            <LinkButton href="/deceased" variant="outline">
              View Register
            </LinkButton>
            <LinkButton href="/deceased/new" variant="accent">
              + Capture New
            </LinkButton>
          </div>
        </div>
        <div className="border-t border-accent-500 bg-accent-500 px-6 py-2 text-center text-sm font-medium text-white">
          Mortuary Services &middot; Sweet Victory Funeral Services (Pty) Ltd
        </div>
      </header>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Bodies in Fridge" value={stats.inFridge} hint="Currently in storage" tone="brand" />
        <StatCard label="Booked In Today" value={stats.bookedInToday} hint="New arrivals" tone="green" />
        <StatCard label="Booked Out (7 days)" value={stats.bookedOutThisWeek} hint="Released to undertakers" tone="accent" />
        <StatCard label="Missing Data" value={stats.missingData.length} hint="Records needing attention" tone="amber" />
      </section>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Recent Activity"
            subtitle="Latest captured records"
            action={
              <Link href="/deceased" className="text-sm font-semibold text-brand-600 hover:underline">
                View all
              </Link>
            }
          />
          <div className="divide-y divide-brand-100">
            {stats.recent.length === 0 && (
              <p className="px-5 py-8 text-center text-sm text-brand-400">
                No records yet. Capture your first deceased record to get started.
              </p>
            )}
            {stats.recent.map((d) => (
              <Link
                key={d.id}
                href={`/deceased/${d.id}`}
                className="flex items-center justify-between px-5 py-3 transition hover:bg-brand-50"
              >
                <div className="flex items-center gap-4">
                  <span className="inline-flex h-9 w-14 items-center justify-center rounded-md bg-amber-100 font-mono text-sm font-bold text-amber-800">
                    {d.tagNo}
                  </span>
                  <div>
                    <div className="font-medium text-brand-800">{d.fullNames}</div>
                    <div className="text-xs text-brand-400">
                      {d.responsibleUndertaker ?? "No undertaker"} &middot;{" "}
                      {formatDate(d.bookedInDate)}
                    </div>
                  </div>
                </div>
                <StatusBadge status={d.status} />
              </Link>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title="Needs Attention" subtitle="Missing required fields" />
          <div className="divide-y divide-brand-100">
            {stats.missingData.length === 0 && (
              <p className="px-5 py-8 text-center text-sm text-brand-400">
                All in-fridge records are complete.
              </p>
            )}
            {stats.missingData.slice(0, 8).map((d) => (
              <Link
                key={d.id}
                href={`/deceased/${d.id}`}
                className="flex items-center justify-between px-5 py-3 transition hover:bg-brand-50"
              >
                <div>
                  <div className="text-sm font-medium text-brand-800">{d.fullNames}</div>
                  <div className="text-xs text-brand-400">Tag #{d.tagNo}</div>
                </div>
                <span className="text-xs font-semibold text-amber-600">Incomplete</span>
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
