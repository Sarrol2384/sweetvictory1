import Link from "next/link";
import { notFound } from "next/navigation";
import { getDeceased, getLookups } from "@/lib/data";
import { DeceasedForm } from "@/components/DeceasedForm";
import { StatusBadge, Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { toDateInputValue, formatDate, daysBetween } from "@/lib/utils";
import type { DeceasedFormValues } from "@/lib/schema";

export const dynamic = "force-dynamic";

export default async function DeceasedDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const numId = parseInt(id, 10);
  if (isNaN(numId)) notFound();

  const [deceased, lookups] = await Promise.all([getDeceased(numId), getLookups()]);
  if (!deceased) notFound();

  const nok = deceased.nextOfKin[0];

  const defaultValues: Partial<DeceasedFormValues> = {
    fullNames: deceased.fullNames,
    idOrBirthCert: deceased.idOrBirthCert ?? undefined,
    gender: (deceased.gender as "MALE" | "FEMALE" | "UNKNOWN") ?? "UNKNOWN",
    dateDeceased: toDateInputValue(deceased.dateDeceased),
    ageAtDeath: deceased.ageAtDeath ?? undefined,
    causeOfDeath: deceased.causeOfDeath ?? undefined,
    maritalStatus: deceased.maritalStatus ?? undefined,
    collectPlace: deceased.collectPlace ?? undefined,
    streetAddress: deceased.streetAddress ?? undefined,
    area: deceased.area ?? undefined,
    propertyWithBody: deceased.propertyWithBody ?? undefined,
    shelfNr: deceased.shelfNr ?? undefined,
    removalDoneBy: deceased.removalDoneBy ?? undefined,
    agent: deceased.agent ?? undefined,
    responsibleUndertaker: deceased.responsibleUndertaker ?? undefined,
    wcNr: deceased.wcNr ?? undefined,
    deathCertNr: deceased.deathCertNr ?? undefined,
    burialOrderNr: deceased.burialOrderNr ?? undefined,
    noticeOfDeathBI: deceased.noticeOfDeathBI ?? undefined,
    abridgedDeathCert: deceased.abridgedDeathCert,
    cremationOnly: deceased.cremationOnly,
    bookedInBy: deceased.bookedInBy ?? undefined,
    bookedInDate: toDateInputValue(deceased.bookedInDate),
    funeralDate: toDateInputValue(deceased.funeralDate),
    notes: deceased.notes ?? undefined,
    nokName: nok?.name ?? undefined,
    nokIdNr: nok?.idNr ?? undefined,
    nokAddress: nok?.address ?? undefined,
    nokContactTel: nok?.contactTel ?? undefined,
    nokRelation: nok?.relation ?? undefined,
  };

  const days =
    deceased.status === "BOOKED_OUT"
      ? deceased.bookOut?.daysIn ?? daysBetween(deceased.bookedInDate, deceased.bookOut?.bookedOutOn)
      : daysBetween(deceased.bookedInDate);

  return (
    <div className="mx-auto max-w-4xl px-6 py-8">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/deceased" className="text-sm text-brand-400 hover:text-brand-600">
            &larr; Register
          </Link>
          <h1 className="font-serif text-2xl font-bold text-brand-800">{deceased.fullNames}</h1>
          <StatusBadge status={deceased.status} />
          {deceased.cremationOnly && <Badge tone="purple">Cremation Only</Badge>}
        </div>
        <div className="flex flex-wrap gap-2">
          <LinkButton href={`/invoices/new?deceasedId=${deceased.id}`} variant="outline">
            New invoice
          </LinkButton>
          <LinkButton href={`/reports/permission/${deceased.id}`} variant="outline">
            Permission Letter
          </LinkButton>
          {deceased.status === "IN_FRIDGE" ? (
            <LinkButton href={`/book-out/${deceased.id}`} variant="accent">
              Book Out
            </LinkButton>
          ) : (
            <Badge tone="neutral">
              Booked out {formatDate(deceased.bookOut?.bookedOutOn)} &middot; {days ?? "-"} days in
            </Badge>
          )}
        </div>
      </header>

      <DeceasedForm
        lookups={lookups}
        defaultValues={defaultValues}
        deceasedId={deceased.id}
        tagNo={deceased.tagNo}
      />
    </div>
  );
}
