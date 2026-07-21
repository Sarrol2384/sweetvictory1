import Link from "next/link";
import { Suspense } from "react";
import { getPolicyHolders } from "@/lib/data";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { PolicyFilters } from "@/components/PolicyFilters";
import { policyStatusLabel } from "@/lib/schema";
import { formatDateShort } from "@/lib/utils";

export const dynamic = "force-dynamic";

function Flag({ on, label, tone }: { on: boolean; label: string; tone: "green" | "amber" | "red" | "neutral" }) {
  if (!on) return null;
  return <Badge tone={tone}>{label}</Badge>;
}

export default async function PoliciesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const page = Math.max(1, parseInt(sp.page ?? "1", 10) || 1);
  const data = await getPolicyHolders({
    q: sp.q?.trim() || undefined,
    agentId: sp.agentId || undefined,
    page,
  });

  const qs = new URLSearchParams();
  if (sp.q) qs.set("q", sp.q);
  if (sp.agentId) qs.set("agentId", sp.agentId);
  const baseQs = qs.toString();

  return (
    <div className="flex h-full min-h-0 flex-col px-6 py-6">
      <header className="mb-4 flex shrink-0 flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-accent-600">Policies</p>
          <h1 className="font-serif text-3xl font-bold text-brand-800">Members &amp; Policies</h1>
          <p className="mt-1 text-sm text-brand-400">
            {data.total.toLocaleString()} member{data.total === 1 ? "" : "s"}
            {sp.agentId ? " for selected agent" : ""}
            {" · "}page {data.page} of {data.pageCount}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <LinkButton href="/policies/search" variant="outline">
            Search
          </LinkButton>
          <LinkButton
            href={sp.agentId ? `/policies/phone-list?agentId=${sp.agentId}` : "/policies/phone-list"}
            variant="outline"
          >
            Main Members Phone List
          </LinkButton>
          <LinkButton href="/policies/receipts" variant="outline">
            Receipts
          </LinkButton>
          <LinkButton
            href={sp.agentId ? `/policies/reports?agentId=${sp.agentId}` : "/policies/reports"}
            variant="outline"
          >
            Reports
          </LinkButton>
          <LinkButton
            href={sp.agentId ? `/policies/new?agentId=${sp.agentId}` : "/policies/new"}
            variant="accent"
          >
            + New Application
          </LinkButton>
        </div>
      </header>

      <Card className="mb-4 shrink-0 p-4">
        <Suspense fallback={<p className="text-sm text-brand-400">Loading filters…</p>}>
          <PolicyFilters agents={data.agents} />
        </Suspense>
      </Card>

      <Card className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="shrink-0">
          <CardHeader
            title="Policy holders"
            subtitle="Click a row for full membership details (read-only)"
          />
        </div>

        <div className="min-h-0 flex-1 overflow-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="sticky top-0 z-10 border-b border-brand-100 bg-stone-50 text-xs uppercase tracking-wide text-brand-500 shadow-sm">
              <tr>
                <th className="bg-stone-50 px-4 py-3">SVF Pol #</th>
                <th className="bg-stone-50 px-4 py-3">Insured</th>
                <th className="bg-stone-50 px-4 py-3">Agent Pol #</th>
                <th className="bg-stone-50 px-4 py-3">ID #</th>
                <th className="bg-stone-50 px-4 py-3">Entry</th>
                <th className="bg-stone-50 px-4 py-3">Cover start</th>
                <th className="bg-stone-50 px-4 py-3">Agent</th>
                <th className="bg-stone-50 px-4 py-3">Flags</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-100 bg-white">
              {data.rows.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-brand-400">
                    No members match these filters.
                  </td>
                </tr>
              )}
              {data.rows.map((r) => (
                <tr key={r.id} className="hover:bg-brand-50/70">
                  <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs font-semibold text-amber-800">
                    <Link href={`/policies/${r.id}`} className="hover:underline">
                      {r.svfPolNr ?? `P${r.accessId}`}
                    </Link>
                  </td>
                  <td className="max-w-[220px] px-4 py-2.5">
                    <Link href={`/policies/${r.id}`} className="font-medium text-brand-800 hover:underline">
                      {r.fullName}
                    </Link>
                    {r.status && (
                      <div className="text-xs text-brand-400">{policyStatusLabel(r.status)}</div>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs text-brand-600">
                    {r.agentPolNr ?? "—"}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs text-brand-600">
                    {r.idNr ?? "—"}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-brand-600">
                    {formatDateShort(r.entryDate)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-brand-600">
                    {formatDateShort(r.coverStart)}
                  </td>
                  <td className="max-w-[140px] truncate px-4 py-2.5 text-brand-600">
                    {r.agentLabel ?? "—"}
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="flex flex-wrap gap-1">
                      <Flag on={r.deceased} label="Deceased" tone="neutral" />
                      <Flag on={r.premPaid} label="Prem paid" tone="green" />
                      <Flag on={r.lapsed} label="Lapsed" tone="amber" />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {data.pageCount > 1 && (
          <div className="flex shrink-0 items-center justify-between border-t border-brand-100 px-4 py-3 text-sm">
            {data.page > 1 ? (
              <Link
                href={`/policies?${baseQs}${baseQs ? "&" : ""}page=${data.page - 1}`}
                className="font-medium text-brand-600 hover:underline"
              >
                ← Previous
              </Link>
            ) : (
              <span />
            )}
            <span className="text-brand-400">
              Page {data.page} / {data.pageCount}
            </span>
            {data.page < data.pageCount ? (
              <Link
                href={`/policies?${baseQs}${baseQs ? "&" : ""}page=${data.page + 1}`}
                className="font-medium text-brand-600 hover:underline"
              >
                Next →
              </Link>
            ) : (
              <span />
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
