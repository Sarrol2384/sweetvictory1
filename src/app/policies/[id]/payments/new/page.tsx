import Link from "next/link";
import { notFound } from "next/navigation";
import { getMemberPayments } from "@/lib/data";
import { ReceiptForm } from "@/components/ReceiptForm";

export const dynamic = "force-dynamic";

export default async function NewReceiptPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const numId = parseInt(id, 10);
  if (isNaN(numId)) notFound();

  const data = await getMemberPayments(numId);
  if (!data) notFound();

  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-4xl flex-col px-6 py-6">
      <header className="mb-4 shrink-0">
        <Link
          href={`/policies/${data.holder.id}/payments`}
          className="text-sm text-brand-400 hover:text-brand-600"
        >
          ← Member&apos;s payments
        </Link>
        <h1 className="mt-2 font-serif text-3xl font-bold text-brand-800">Create Receipt</h1>
        <p className="mt-1 text-sm text-brand-400">
          {data.holder.fullName} · {data.holder.polNr}
          {data.holder.categoryLabel ? ` · ${data.holder.categoryLabel}` : ""}
        </p>
      </header>

      <ReceiptForm
        mode="create"
        policyHolderId={data.holder.id}
        methods={data.methods}
        premies={data.premies}
        categoryLabel={data.holder.categoryLabel}
        defaultValues={{
          policyNo: data.holder.polNr,
        }}
      />
    </div>
  );
}
