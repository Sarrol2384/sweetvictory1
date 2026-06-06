import { getLookups } from "@/lib/data";
import { DeceasedForm } from "@/components/DeceasedForm";

export const dynamic = "force-dynamic";

export default async function NewDeceasedPage() {
  const lookups = await getLookups();

  return (
    <div className="mx-auto max-w-4xl px-6 py-8">
      <header className="mb-6">
        <h1 className="font-serif text-3xl font-bold text-brand-800">Capture Deceased</h1>
        <p className="mt-1 text-sm text-brand-400">
          A new tag number is assigned automatically on save.
        </p>
      </header>
      <DeceasedForm lookups={lookups} tagNo="New" />
    </div>
  );
}
