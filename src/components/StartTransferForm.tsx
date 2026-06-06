"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { startTransfer } from "@/app/ops/actions";
import { FormRow, Input, Select, Textarea } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";

export function StartTransferForm({
  deceasedOptions,
  undertakers,
}: {
  deceasedOptions: { id: number; label: string }[];
  undertakers: string[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [type, setType] = useState("INTERNAL");

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setError(null);
    startTransition(async () => {
      const r = await startTransfer(Object.fromEntries(fd.entries()));
      if (!r.ok) setError(r.error ?? "Failed");
      else router.refresh();
    });
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <FormRow label="Deceased" htmlFor="deceasedId">
        <Select id="deceasedId" name="deceasedId" required defaultValue="">
          <option value="" disabled>
            Select...
          </option>
          {deceasedOptions.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </Select>
      </FormRow>
      <FormRow label="Transfer type" htmlFor="transferType">
        <Select
          id="transferType"
          name="transferType"
          value={type}
          onChange={(e) => setType(e.target.value)}
        >
          <option value="INTERNAL">Internal T/Over</option>
          <option value="EXTERNAL">External T/Over</option>
        </Select>
      </FormRow>
      <FormRow label="From undertaker" htmlFor="fromUndertaker">
        <Input id="fromUndertaker" name="fromUndertaker" list="ut-list" />
      </FormRow>
      <FormRow label="To undertaker" htmlFor="toUndertaker">
        <Input id="toUndertaker" name="toUndertaker" list="ut-list" />
      </FormRow>
      <datalist id="ut-list">
        {undertakers.map((u) => (
          <option key={u} value={u} />
        ))}
      </datalist>
      <FormRow label="Handled by" htmlFor="handledBy">
        <Input id="handledBy" name="handledBy" />
      </FormRow>
      <FormRow label="Notes" htmlFor="notes">
        <Textarea id="notes" name="notes" />
      </FormRow>
      {error && <p className="text-sm text-accent-600">{error}</p>}
      <Button type="submit" variant="accent" disabled={isPending}>
        {isPending ? "Starting..." : "Start Transfer"}
      </Button>
    </form>
  );
}
