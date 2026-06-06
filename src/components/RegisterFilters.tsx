"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { Input, Select } from "@/components/ui/Field";

export function RegisterFilters({
  undertakers,
  agents,
}: {
  undertakers: string[];
  agents: string[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const update = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value) params.set(key, value);
      else params.delete(key);
      router.push(`/deceased?${params.toString()}`);
    },
    [router, searchParams],
  );

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
      <Input
        placeholder="Search name, ID or tag #"
        defaultValue={searchParams.get("q") ?? ""}
        onChange={(e) => update("q", e.target.value)}
      />
      <Select
        defaultValue={searchParams.get("status") ?? "IN_FRIDGE"}
        onChange={(e) => update("status", e.target.value)}
      >
        <option value="IN_FRIDGE">In Fridge</option>
        <option value="BOOKED_OUT">Booked Out</option>
        <option value="ALL">All Records</option>
      </Select>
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
      <Select
        defaultValue={searchParams.get("agent") ?? ""}
        onChange={(e) => update("agent", e.target.value)}
      >
        <option value="">All Agents</option>
        {agents.map((a) => (
          <option key={a} value={a}>
            {a}
          </option>
        ))}
      </Select>
      <Select
        defaultValue={searchParams.get("paid") ?? "ALL"}
        onChange={(e) => update("paid", e.target.value)}
      >
        <option value="ALL">All Paid</option>
        <option value="true">Paid</option>
        <option value="false">Unpaid</option>
      </Select>
    </div>
  );
}
