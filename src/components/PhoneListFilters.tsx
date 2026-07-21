"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Select } from "@/components/ui/Field";
import { cn } from "@/lib/utils";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export function PhoneListFilters({
  agents,
}: {
  agents: { accessId: number; label: string }[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const letter = (searchParams.get("letter") ?? "").toUpperCase();
  const agentId = searchParams.get("agentId") ?? "";

  const hrefFor = (nextLetter: string | null) => {
    const params = new URLSearchParams();
    if (nextLetter) params.set("letter", nextLetter);
    if (agentId) params.set("agentId", agentId);
    const qs = params.toString();
    return qs ? `/policies/phone-list?${qs}` : "/policies/phone-list";
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-[220px]">
          <label className="mb-1 block text-xs font-medium text-brand-500" htmlFor="agentId">
            Agent
          </label>
          <Select
            id="agentId"
            value={agentId}
            onChange={(e) => {
              const params = new URLSearchParams();
              if (letter) params.set("letter", letter);
              if (e.target.value) params.set("agentId", e.target.value);
              const qs = params.toString();
              router.push(qs ? `/policies/phone-list?${qs}` : "/policies/phone-list");
            }}
          >
            <option value="">All agents</option>
            {agents.map((a) => (
              <option key={a.accessId} value={String(a.accessId)}>
                {a.label}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="flex flex-wrap gap-1">
        <Link
          href={hrefFor(null)}
          className={cn(
            "rounded-md px-2.5 py-1.5 text-xs font-semibold",
            !letter
              ? "bg-accent-500 text-white"
              : "bg-brand-100 text-brand-700 hover:bg-brand-200",
          )}
        >
          All
        </Link>
        {LETTERS.map((L) => (
          <Link
            key={L}
            href={hrefFor(L)}
            className={cn(
              "rounded-md px-2.5 py-1.5 text-xs font-semibold",
              letter === L
                ? "bg-accent-500 text-white"
                : "bg-brand-100 text-brand-700 hover:bg-brand-200",
            )}
          >
            {L}
          </Link>
        ))}
      </div>
    </div>
  );
}
