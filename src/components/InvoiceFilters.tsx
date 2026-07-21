"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";

export function InvoiceFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const q = searchParams.get("q") ?? "";

  return (
    <form
      className="flex flex-wrap items-end gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const next = String(fd.get("q") ?? "").trim();
        router.push(next ? `/invoices?q=${encodeURIComponent(next)}` : "/invoices");
      }}
    >
      <div className="min-w-[220px] flex-1">
        <label className="mb-1 block text-xs font-medium text-brand-500" htmlFor="q">
          Search
        </label>
        <Input
          id="q"
          name="q"
          defaultValue={q}
          placeholder="Tag #, deceased name, undertaker…"
        />
      </div>
      <Button type="submit" variant="accent">
        Filter
      </Button>
      {q && (
        <button
          type="button"
          className="text-sm font-medium text-brand-600 hover:underline"
          onClick={() => router.push("/invoices")}
        >
          Clear
        </button>
      )}
    </form>
  );
}
