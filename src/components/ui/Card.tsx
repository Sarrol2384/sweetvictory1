import { cn } from "@/lib/utils";

export function Card({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border border-brand-100 bg-white shadow-card",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between border-b border-brand-100 px-5 py-4">
      <div>
        <h2 className="font-serif text-lg font-semibold text-brand-800">{title}</h2>
        {subtitle && <p className="text-sm text-brand-400">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  tone = "brand",
}: {
  label: string;
  value: string | number;
  hint?: string;
  tone?: "brand" | "accent" | "green" | "amber";
}) {
  const tones: Record<string, string> = {
    brand: "from-brand-600 to-brand-800",
    accent: "from-accent-500 to-accent-700",
    green: "from-emerald-600 to-emerald-800",
    amber: "from-amber-500 to-amber-700",
  };
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl bg-gradient-to-br p-5 text-white shadow-card",
        tones[tone],
      )}
    >
      <div className="text-sm font-medium text-white/80">{label}</div>
      <div className="mt-2 font-serif text-4xl font-bold">{value}</div>
      {hint && <div className="mt-1 text-xs text-white/70">{hint}</div>}
    </div>
  );
}
