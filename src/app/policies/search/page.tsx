import Link from "next/link";
import { Suspense } from "react";
import { searchPolicyMembers } from "@/lib/data";
import { Card, CardHeader } from "@/components/ui/Card";
import { LinkButton } from "@/components/ui/Button";
import { MemberSearchForm } from "@/components/MemberSearchForm";
import { policyStatusLabel } from "@/lib/schema";

export const dynamic = "force-dynamic";

export default async function PolicySearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const page = Math.max(1, parseInt(sp.page ?? "1", 10) || 1);
  const data = await searchPolicyMembers({ q: sp.q, page });

  const qs = new URLSearchParams();
  if (data.q) qs.set("q", data.q);
  const baseQs = qs.toString();

  return (
    <div className="flex h-full min-h-0 flex-col px-6 py-6">
      <header className="mb-4 flex shrink-0 flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-accent-600">Policies</p>
          <h1 className="font-serif text-3xl font-bold text-brand-800">Search Main Member</h1>
          <p className="mt-1 text-sm text-brand-400">
            Find a member by name, ID, policy number, phone, or address.
          </p>
        </div>
        <div className="flex gap-2">
          <LinkButton href="/policies/phone-list" variant="outline">
            Main Members Phone List
          </LinkButton>
          <LinkButton href="/policies" variant="outline">
            Members hub
          </LinkButton>
        </div>
      </header>

      <Card className="mb-4 shrink-0 p-4">
        <Suspense fallback={<p className="text-sm text-brand-400">Loading…</p>}>
          <MemberSearchForm />
        </Suspense>
      </Card>

      <Card className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="shrink-0">
          <CardHeader
            title="Results"
            subtitle={
              data.q
                ? `${data.total.toLocaleString()} match${data.total === 1 ? "" : "es"} for “${data.q}”`
                : "Enter a search term above"
            }
          />
        </div>
        <div className="min-h-0 flex-1 overflow-auto">
          {!data.q ? (
            <p className="px-5 py-12 text-center text-sm text-brand-400">
              Search to open a membership application.
            </p>
          ) : data.rows.length === 0 ? (
            <p className="px-5 py-12 text-center text-sm text-brand-400">No members found.</p>
          ) : (
            <table className="min-w-full text-left text-sm">
              <thead className="sticky top-0 z-10 border-b border-brand-100 bg-stone-50 text-xs uppercase tracking-wide text-brand-500 shadow-sm">
                <tr>
                  <th className="bg-stone-50 px-4 py-3">Pol #</th>
                  <th className="bg-stone-50 px-4 py-3">Main member</th>
                  <th className="bg-stone-50 px-4 py-3">ID #</th>
                  <th className="bg-stone-50 px-4 py-3">Cell</th>
                  <th className="bg-stone-50 px-4 py-3">City</th>
                  <th className="bg-stone-50 px-4 py-3">Agent</th>
                  <th className="bg-stone-50 px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-100 bg-white">
                {data.rows.map((r) => (
                  <tr key={r.id} className="hover:bg-brand-50/70">
                    <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs font-semibold text-amber-800">
                      <Link href={`/policies/${r.id}`} className="hover:underline">
                        {r.svfPolNr ?? `P${r.accessId}`}
                      </Link>
                    </td>
                    <td className="px-4 py-2.5">
                      <Link
                        href={`/policies/${r.id}`}
                        className="font-medium text-brand-800 hover:underline"
                      >
                        {r.fullName}
                      </Link>
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs text-brand-600">
                      {r.idNr ?? "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-brand-600">
                      {r.cellNr ?? r.homeTel ?? "—"}
                    </td>
                    <td className="max-w-[140px] truncate px-4 py-2.5 text-brand-600">
                      {r.city ?? "—"}
                    </td>
                    <td className="max-w-[140px] truncate px-4 py-2.5 text-brand-600">
                      {r.agentLabel ?? "—"}
                    </td>
                    <td className="px-4 py-2.5 text-brand-500">
                      {policyStatusLabel(r.status)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {data.q && data.pageCount > 1 && (
          <div className="flex shrink-0 items-center justify-between border-t border-brand-100 px-4 py-3 text-sm">
            {data.page > 1 ? (
              <Link
                href={`/policies/search?${baseQs}&page=${data.page - 1}`}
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
                href={`/policies/search?${baseQs}&page=${data.page + 1}`}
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
