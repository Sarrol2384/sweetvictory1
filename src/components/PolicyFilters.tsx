"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { Input, Select } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";

export function PolicyFilters({
  agents,
}: {
  agents: { accessId: number; label: string }[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const push = useCallback(
    (next: URLSearchParams) => {
      next.delete("page");
      const qs = next.toString();
      router.push(qs ? `/policies?${qs}` : "/policies");
    },
    [router],
  );

  return (
    <form
      className="flex flex-wrap items-end gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const params = new URLSearchParams();
        const q = String(fd.get("q") ?? "").trim();
        const agentId = String(fd.get("agentId") ?? "");
        if (q) params.set("q", q);
        if (agentId) params.set("agentId", agentId);
        push(params);
      }}
    >
      <div className="min-w-[200px] flex-1">
        <label className="mb-1 block text-xs font-medium text-brand-500" htmlFor="q">
          Search
        </label>
        <Input
          id="q"
          name="q"
          defaultValue={searchParams.get("q") ?? ""}
          placeholder="Name, ID, SVF pol #, cell…"
        />
      </div>
      <div className="min-w-[220px]">
        <label className="mb-1 block text-xs font-medium text-brand-500" htmlFor="agentId">
          Agent
        </label>
        <Select id="agentId" name="agentId" defaultValue={searchParams.get("agentId") ?? ""}>
          <option value="">All agents</option>
          {agents.map((a) => (
            <option key={a.accessId} value={String(a.accessId)}>
              {a.label}
            </option>
          ))}
        </Select>
      </div>
      <Button type="submit" variant="accent">
        Filter
      </Button>
      {(searchParams.get("q") || searchParams.get("agentId")) && (
        <button
          type="button"
          className="text-sm font-medium text-brand-600 hover:underline"
          onClick={() => router.push("/policies")}
        >
          Clear
        </button>
      )}
    </form>
  );
}
