import Link from "next/link";
import { notFound } from "next/navigation";
import { getPolicyHolder, getPolisAgents, getPolisBranches, getPremieCategories } from "@/lib/data";
import { PolicyApplicationForm } from "@/components/PolicyApplicationForm";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { LinkButton } from "@/components/ui/Button";
import { formatMoney, policyStatusLabel } from "@/lib/schema";
import { formatDateShort, toDateInputValue } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function PolicyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const numId = parseInt(id, 10);
  if (isNaN(numId)) notFound();

  const [holder, agents, branches, categories] = await Promise.all([
    getPolicyHolder(numId),
    getPolisAgents(),
    getPolisBranches(),
    getPremieCategories(),
  ]);
  if (!holder) notFound();

  const fullName =
    [holder.firstNames, holder.surname].filter(Boolean).join(" ").trim() || "Member";
  const link = holder.agentLinks[0];

  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-5xl flex-col px-6 py-6">
      <header className="mb-4 flex shrink-0 flex-wrap items-end justify-between gap-4">
        <div>
          <Link href="/policies" className="text-sm text-brand-400 hover:text-brand-600">
            ← Members &amp; Policies
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="font-serif text-3xl font-bold text-brand-800">{fullName}</h1>
            <Badge tone={holder.status === "Temporary" ? "amber" : "blue"}>
              {policyStatusLabel(holder.status)}
            </Badge>
            {link?.deceased && <Badge tone="neutral">Deceased</Badge>}
            {link?.lapsed && <Badge tone="amber">Lapsed</Badge>}
            {link?.premPaid && <Badge tone="green">Prem paid</Badge>}
          </div>
          <p className="mt-1 text-sm text-brand-400">
            {holder.svfPolNr ?? `Access PolID ${holder.accessId}`}
            {holder.agentLabel ? ` · Agent: ${holder.agentLabel}` : ""}
            {holder.age != null ? ` · Age ${holder.age}` : ""}
            {holder.category
              ? ` · Cat ${
                  categories.find((c) => c.code === holder.category)?.name ?? holder.category
                }`
              : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <LinkButton href={`/policies/${holder.id}/payments`} variant="outline">
            Payments
          </LinkButton>
          <LinkButton href={`/policies/${holder.id}/fees`} variant="outline">
            Add fees
          </LinkButton>
          <LinkButton href={`/policies/${holder.id}/payments/new`} variant="accent">
            + Receipt
          </LinkButton>
        </div>
      </header>

      <PolicyApplicationForm
        key={`${holder.id}-${holder.status}-${holder.spouses.length}-${holder.dependants.length}-${holder.beneficiaries.length}`}
        mode="edit"
        policyHolderId={holder.id}
        agents={agents}
        branches={branches}
        categories={categories}
        defaultValues={{
          firstNames: holder.firstNames ?? "",
          surname: holder.surname ?? "",
          idNr: holder.idNr ?? "",
          dateOfBirth: toDateInputValue(holder.dateOfBirth),
          age: holder.age ?? undefined,
          nationality: holder.nationality ?? "",
          birthCountry: holder.birthCountry ?? "",
          resideCountry: holder.resideCountry ?? "",
          category: holder.category ?? "",
          occupation: holder.occupation ?? "",
          email: holder.email ?? "",
          fundSource: holder.fundSource ?? "",
          address: holder.address ?? "",
          city: holder.city ?? "",
          postalCode: holder.postalCode ?? "",
          province: holder.province ?? "",
          homeTel: holder.homeTel ?? "",
          workTel: holder.workTel ?? "",
          cellNr: holder.cellNr ?? "",
          status: holder.status ?? "1",
          entryDate: toDateInputValue(holder.entryDate),
          coverStart: toDateInputValue(holder.coverStart),
          agentPolNr: holder.agentPolNr ?? "",
          schemeCode: holder.schemeCode ?? "",
          notes: holder.notes ?? "",
          svfPolNr: holder.svfPolNr ?? "",
          branch: holder.branch ?? "",
          agentId: holder.agentId ?? undefined,
          spouses: holder.spouses.map((s) => ({
            firstNames: s.firstNames ?? "",
            surname: s.surname ?? "",
            idNr: s.idNr ?? "",
            dateOfBirth: toDateInputValue(s.dateOfBirth),
            relationship: s.relationship ?? "",
            address: s.address ?? "",
            city: s.city ?? "",
            postalCode: s.postalCode ?? "",
            province: s.province ?? "",
            homeTel: s.homeTel ?? "",
            workTel: s.workTel ?? "",
            cell: s.cell ?? "",
            email: s.email ?? "",
            age: s.age ?? undefined,
            status: s.status ?? "",
            notes: s.notes ?? "",
          })),
          dependants: holder.dependants.map((d) => ({
            firstName: d.firstName ?? "",
            surname: d.surname ?? "",
            idNr: d.idNr ?? "",
            dateOfBirth: toDateInputValue(d.dateOfBirth),
            age: d.age ?? undefined,
            status: d.status ?? "",
            student: d.student ?? false,
            notes: d.notes ?? "",
          })),
          beneficiaries: holder.beneficiaries.map((b) => ({
            firstNames: b.firstNames ?? "",
            surname: b.surname ?? "",
            idNr: b.idNr ?? "",
            dateOfBirth: toDateInputValue(b.dateOfBirth),
            address: b.address ?? "",
            city: b.city ?? "",
            postalCode: b.postalCode ?? "",
            province: b.province ?? "",
            homeTel: b.homeTel ?? "",
            cellNr: b.cellNr ?? "",
            workTel: b.workTel ?? "",
            email: b.email ?? "",
            occupation: b.occupation ?? "",
            age: b.age ?? undefined,
            status: b.status ?? "",
            notes: b.notes ?? "",
          })),
        }}
      />

      <Card className="mt-6 shrink-0">
        <CardHeader
          title="Recent payments"
          subtitle={`${holder.payments.length} latest`}
          action={
            <Link
              href={`/policies/${holder.id}/payments`}
              className="text-sm font-semibold text-brand-600 hover:underline"
            >
              View all
            </Link>
          }
        />
        {holder.payments.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-brand-400">
            No payments yet.{" "}
            <Link href={`/policies/${holder.id}/payments/new`} className="font-medium hover:underline">
              Create a receipt
            </Link>{" "}
            or{" "}
            <Link href={`/policies/${holder.id}/fees`} className="font-medium hover:underline">
              add fees
            </Link>
            .
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-brand-100 bg-stone-50 text-xs uppercase text-brand-500">
                <tr>
                  <th className="px-4 py-2">Date</th>
                  <th className="px-4 py-2">Amount</th>
                  <th className="px-4 py-2">Receipt</th>
                  <th className="px-4 py-2">Policy #</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-100">
                {holder.payments.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-2">{formatDateShort(p.paymentDate)}</td>
                    <td className="px-4 py-2">{formatMoney(p.amount)}</td>
                    <td className="px-4 py-2 font-mono text-xs">{p.receiptNr ?? "—"}</td>
                    <td className="px-4 py-2 font-mono text-xs">{p.policyNo ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
