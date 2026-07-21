"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { Select } from "@/components/ui/Field";
import { PrintButton } from "@/components/PrintButton";

const REPORTS = [
  { value: "annual", label: "Annual Members Payments" },
  { value: "policies", label: "Policies for Agent" },
  { value: "paid", label: "Policy Paid Summary" },
  { value: "over21", label: "Dependants Over 21" },
] as const;

export function PolicyReportToolbar({
  agents,
  years,
}: {
  agents: { accessId: number; label: string }[];
  years: number[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const update = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value) params.set(key, value);
      else params.delete(key);
      router.push(`/policies/reports?${params.toString()}`);
    },
    [router, searchParams],
  );

  const report = searchParams.get("report") ?? "annual";
  const needsYear = report === "annual";
  const needsAgent = report === "annual" || report === "policies" || report === "paid";

  return (
    <div className="no-print space-y-4 rounded-xl border border-brand-100 bg-white p-4 shadow-card">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase text-brand-400">Report</label>
          <Select value={report} onChange={(e) => update("report", e.target.value)}>
            {REPORTS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase text-brand-400">
            Agent{needsAgent ? " (required)" : " (optional)"}
          </label>
          <Select
            value={searchParams.get("agentId") ?? ""}
            onChange={(e) => update("agentId", e.target.value)}
          >
            <option value="">{needsAgent ? "Select an agent…" : "All agents"}</option>
            {agents.map((a) => (
              <option key={a.accessId} value={String(a.accessId)}>
                {a.label}
              </option>
            ))}
          </Select>
        </div>
        {needsYear && (
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-brand-400">Year</label>
            <Select
              value={searchParams.get("year") ?? String(new Date().getFullYear())}
              onChange={(e) => update("year", e.target.value)}
            >
              {years.map((y) => (
                <option key={y} value={String(y)}>
                  {y}
                </option>
              ))}
            </Select>
          </div>
        )}
        <div className="flex items-end">
          <PrintButton className="w-full" variant="primary" />
        </div>
      </div>
    </div>
  );
}
