import Link from "next/link";
import { getPolisAgents, getPolisBranches, getPremieCategories } from "@/lib/data";
import { PolicyApplicationForm } from "@/components/PolicyApplicationForm";
import { addMonths, toDateInputValue } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function NewPolicyPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const agentIdRaw = sp.agentId ? parseInt(sp.agentId, 10) : NaN;
  const [agents, branches, categories] = await Promise.all([
    getPolisAgents(),
    getPolisBranches(),
    getPremieCategories(),
  ]);

  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-5xl flex-col px-6 py-6">
      <header className="mb-4 shrink-0">
        <Link href="/policies" className="text-sm text-brand-400 hover:text-brand-600">
          ← Members &amp; Policies
        </Link>
        <h1 className="mt-2 font-serif text-3xl font-bold text-brand-800">
          Start New Application
        </h1>
        <p className="mt-1 text-sm text-brand-400">
          Creates a temporary membership. Cover starts after the 6-month waiting period. Join
          category is fixed for the life of the policy.
        </p>
      </header>

      <PolicyApplicationForm
        mode="create"
        agents={agents}
        branches={branches}
        categories={categories}
        defaultValues={{
          status: "Temporary",
          entryDate: toDateInputValue(new Date()),
          coverStart: toDateInputValue(addMonths(new Date(), 6)),
          agentId: Number.isFinite(agentIdRaw) ? agentIdRaw : undefined,
        }}
      />
    </div>
  );
}
