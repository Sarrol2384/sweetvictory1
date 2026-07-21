import Link from "next/link";
import {
  getDeceasedOptionsForInvoice,
  getInvoiceCustomers,
  getInvoiceItems,
} from "@/lib/data";
import { InvoiceForm } from "@/components/InvoiceForm";

export const dynamic = "force-dynamic";

export default async function NewInvoicePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const deceasedIdRaw = sp.deceasedId ? parseInt(sp.deceasedId, 10) : NaN;
  const [deceasedOptions, customers, items] = await Promise.all([
    getDeceasedOptionsForInvoice(),
    getInvoiceCustomers(),
    getInvoiceItems(),
  ]);

  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-4xl flex-col px-6 py-6">
      <header className="mb-4 shrink-0">
        <Link href="/invoices" className="text-sm text-brand-400 hover:text-brand-600">
          ← Invoices
        </Link>
        <h1 className="mt-2 font-serif text-3xl font-bold text-brand-800">New Invoice</h1>
        <p className="mt-1 text-sm text-brand-400">
          Create a mortuary service invoice for a deceased record.
        </p>
      </header>

      <InvoiceForm
        deceasedOptions={deceasedOptions}
        customers={customers}
        items={items}
        defaultDeceasedId={Number.isFinite(deceasedIdRaw) ? deceasedIdRaw : undefined}
      />
    </div>
  );
}
