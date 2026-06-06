import Link from "next/link";
import { notFound } from "next/navigation";
import { getDeceased } from "@/lib/data";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { BookOutForm } from "@/components/BookOutForm";
import { toDateInputValue, formatDate, daysBetween } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function BookOutPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const numId = parseInt(id, 10);
  if (isNaN(numId)) notFound();

  const deceased = await getDeceased(numId);
  if (!deceased) notFound();

  const daysInSoFar = daysBetween(deceased.bookedInDate);

  return (
    <div className="mx-auto max-w-3xl px-6 py-8">
      <header className="mb-6 flex items-center gap-3">
        <Link href={`/deceased/${deceased.id}`} className="text-sm text-brand-400 hover:text-brand-600">
          &larr; Back
        </Link>
        <h1 className="font-serif text-2xl font-bold text-brand-800">Body Book Out Record</h1>
      </header>

      <Card className="mb-5 p-5">
        <div className="flex flex-wrap items-center gap-x-8 gap-y-2 text-sm">
          <div>
            <span className="text-brand-400">Tag</span>{" "}
            <span className="font-mono font-bold text-amber-700">{deceased.tagNo}</span>
          </div>
          <div>
            <span className="text-brand-400">Deceased</span>{" "}
            <span className="font-semibold text-brand-800">{deceased.fullNames}</span>
          </div>
          <div>
            <span className="text-brand-400">Booked In</span>{" "}
            <span className="font-medium text-brand-700">{formatDate(deceased.bookedInDate)}</span>
          </div>
          <div>
            <span className="text-brand-400">Days In</span>{" "}
            <Badge tone="amber">{daysInSoFar ?? "-"}</Badge>
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader title="Dispatch Details" subtitle="Record the release of the body" />
        <div className="p-5">
          <BookOutForm
            deceasedId={deceased.id}
            defaults={{
              companyUndertaker: deceased.responsibleUndertaker ?? undefined,
              bookedInOn: toDateInputValue(deceased.bookedInDate),
              bookedOutOn: toDateInputValue(new Date()),
              bookOutForCremation: deceased.cremationOnly,
            }}
          />
        </div>
      </Card>
    </div>
  );
}
