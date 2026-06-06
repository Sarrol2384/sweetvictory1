"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { Input, Select } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";

export function ReportToolbar({ undertakers }: { undertakers: string[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const update = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value) params.set(key, value);
      else params.delete(key);
      router.push(`/reports?${params.toString()}`);
    },
    [router, searchParams],
  );

  const report = searchParams.get("report") ?? "fridge";

  return (
    <div className="no-print mb-6 space-y-4 rounded-xl border border-brand-100 bg-white p-4 shadow-card">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3 lg:grid-cols-5">
        <div className="lg:col-span-1">
          <label className="mb-1 block text-xs font-semibold uppercase text-brand-400">Report</label>
          <Select value={report} onChange={(e) => update("report", e.target.value)}>
            <option value="fridge">Current Fridge Register</option>
            <option value="bookedout">Bodies Booked Out (Period)</option>
            <option value="funeral">Funeral Lists</option>
            <option value="collected">Collected By Lists</option>
          </Select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase text-brand-400">From</label>
          <Input
            type="date"
            defaultValue={searchParams.get("from") ?? ""}
            onChange={(e) => update("from", e.target.value)}
            disabled={report === "fridge"}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase text-brand-400">To</label>
          <Input
            type="date"
            defaultValue={searchParams.get("to") ?? ""}
            onChange={(e) => update("to", e.target.value)}
            disabled={report === "fridge"}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase text-brand-400">Undertaker</label>
          <Select
            defaultValue={searchParams.get("undertaker") ?? ""}
            onChange={(e) => update("undertaker", e.target.value)}
          >
            <option value="">All Undertakers</option>
            {undertakers.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex items-end">
          <Button type="button" variant="primary" className="w-full" onClick={() => window.print()}>
            Print / Save PDF
          </Button>
        </div>
      </div>
    </div>
  );
}
