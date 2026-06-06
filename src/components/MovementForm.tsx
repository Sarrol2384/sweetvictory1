"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createMovement } from "@/app/ops/actions";
import { FormRow, Input, Select, Textarea } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { toDateInputValue } from "@/lib/utils";

export function MovementForm({
  deceasedOptions,
}: {
  deceasedOptions: { id: number; label: string }[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setError(null);
    startTransition(async () => {
      const r = await createMovement(Object.fromEntries(fd.entries()));
      if (!r.ok) setError(r.error ?? "Failed");
      else {
        router.refresh();
        (e.target as HTMLFormElement).reset();
      }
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
      <FormRow label="Date" htmlFor="movedAt">
        <Input
          id="movedAt"
          name="movedAt"
          type="date"
          defaultValue={toDateInputValue(new Date())}
        />
      </FormRow>
      <FormRow label="From" htmlFor="fromLocation">
        <Input id="fromLocation" name="fromLocation" placeholder="e.g. Shelf A12" />
      </FormRow>
      <FormRow label="To" htmlFor="toLocation">
        <Input id="toLocation" name="toLocation" placeholder="e.g. Prep room" />
      </FormRow>
      <FormRow label="Reason" htmlFor="reason">
        <Input id="reason" name="reason" />
      </FormRow>
      <FormRow label="Handled by" htmlFor="handledBy">
        <Input id="handledBy" name="handledBy" placeholder="e.g. Victor Petersen" />
      </FormRow>
      <FormRow label="Notes" htmlFor="notes">
        <Textarea id="notes" name="notes" />
      </FormRow>
      {error && <p className="text-sm text-accent-600">{error}</p>}
      <Button type="submit" variant="accent" disabled={isPending}>
        {isPending ? "Saving..." : "Add Movement"}
      </Button>
    </form>
  );
}
