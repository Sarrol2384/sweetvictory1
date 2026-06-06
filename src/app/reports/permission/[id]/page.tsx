import Link from "next/link";
import { notFound } from "next/navigation";
import { getDeceased } from "@/lib/data";
import { formatDate, GENDER_LABELS } from "@/lib/utils";
import { PrintButton } from "@/components/PrintButton";

export const dynamic = "force-dynamic";

export default async function PermissionLetterPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const numId = parseInt(id, 10);
  if (isNaN(numId)) notFound();

  const deceased = await getDeceased(numId);
  if (!deceased) notFound();

  const nok = deceased.nextOfKin[0];

  return (
    <div className="mx-auto max-w-3xl px-6 py-8">
      <div className="no-print mb-4 flex items-center justify-between">
        <Link href={`/deceased/${deceased.id}`} className="text-sm text-brand-500 hover:underline">
          &larr; Back to record
        </Link>
        <PrintButton />
      </div>

      <article className="print-container rounded-xl border border-brand-200 bg-white p-10 shadow-card">
        <header className="border-b-2 border-accent-500 pb-4 text-center">
          <h1 className="font-serif text-2xl font-bold text-stone-900">
            Sweet Victory Funeral Services (Pty) Ltd
          </h1>
          <p className="mt-1 text-sm text-accent-600">Permission Letter</p>
          <p className="text-xs text-brand-500">
            22 Electron Rd, Blackheath, Cape Town, 7581 &middot; 083 809 8525
          </p>
        </header>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-brand-800">
          <p>{formatDate(new Date())}</p>

          <p>To Whom It May Concern,</p>

          <p>
            This letter serves as permission for the release and handling of the mortal remains of:
          </p>

          <table className="w-full border border-brand-200 text-left">
            <tbody>
              <tr className="border-b border-brand-100">
                <td className="bg-brand-50 px-3 py-2 font-semibold">Tag No</td>
                <td className="px-3 py-2 font-mono">{deceased.tagNo}</td>
              </tr>
              <tr className="border-b border-brand-100">
                <td className="bg-brand-50 px-3 py-2 font-semibold">Full Names</td>
                <td className="px-3 py-2">{deceased.fullNames}</td>
              </tr>
              <tr className="border-b border-brand-100">
                <td className="bg-brand-50 px-3 py-2 font-semibold">ID / Birth Cert</td>
                <td className="px-3 py-2">{deceased.idOrBirthCert ?? "N/A"}</td>
              </tr>
              <tr className="border-b border-brand-100">
                <td className="bg-brand-50 px-3 py-2 font-semibold">Date Deceased</td>
                <td className="px-3 py-2">{formatDate(deceased.dateDeceased)}</td>
              </tr>
              <tr className="border-b border-brand-100">
                <td className="bg-brand-50 px-3 py-2 font-semibold">Gender</td>
                <td className="px-3 py-2">{GENDER_LABELS[deceased.gender]}</td>
              </tr>
              <tr className="border-b border-brand-100">
                <td className="bg-brand-50 px-3 py-2 font-semibold">Responsible Undertaker</td>
                <td className="px-3 py-2">{deceased.responsibleUndertaker ?? "N/A"}</td>
              </tr>
              {nok && (
                <tr>
                  <td className="bg-brand-50 px-3 py-2 font-semibold">Next of Kin</td>
                  <td className="px-3 py-2">
                    {nok.name}
                    {nok.relation && ` (${nok.relation})`}
                    {nok.contactTel && ` — ${nok.contactTel}`}
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          <p>
            The above remains are registered at our mortuary facility. We hereby grant permission
            for the undertaker named above, or their authorised representative, to collect and
            transport the remains in accordance with applicable regulations.
          </p>

          <div className="mt-12 border-t border-brand-200 pt-8">
            <p className="font-semibold">Authorised by:</p>
            <p className="mt-8 border-b border-brand-400 pb-1">_______________________________</p>
            <p className="mt-2 text-brand-500">Sweet Victory Funeral Services</p>
          </div>
        </div>
      </article>
    </div>
  );
}
