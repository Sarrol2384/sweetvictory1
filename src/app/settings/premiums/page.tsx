import { getPremiumsAdmin } from "@/lib/data";
import { PremiumsAdmin } from "@/components/settings/PremiumsAdmin";
import { requirePagePermission } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function PremiumsSettingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  await requirePagePermission("manageSettings", "/settings/account");
  const sp = await searchParams;
  const data = await getPremiumsAdmin({ category: sp.category || undefined });

  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-6xl flex-col px-6 py-6">
      <header className="mb-4 shrink-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-accent-600">Policies</p>
        <h1 className="font-serif text-3xl font-bold text-brand-800">Category &amp; Premiums</h1>
        <p className="mt-1 text-sm text-brand-400">
          Manage join categories and premie tiers (cover / risk / premie amounts). Members keep the
          category they join.
        </p>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto pb-8">
        <PremiumsAdmin
          categories={data.categories}
          premies={data.premies}
          selectedCategory={data.selectedCategory}
        />
      </div>
    </div>
  );
}
