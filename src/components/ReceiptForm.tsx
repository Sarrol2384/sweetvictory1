"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { receiptSchema, type ReceiptFormValues } from "@/lib/schema";
import { createReceipt, updateReceipt } from "@/app/policies/payments-actions";
import { FormRow, Input, Select, Textarea, FieldGroup } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { MONTH_LABELS } from "@/lib/schema";
import { toDateInputValue } from "@/lib/utils";

type MethodOpt = { accessId: number; name: string };
type PremieOpt = {
  accessId: number;
  label: string;
  premieAmt: number | null;
};

export function ReceiptForm({
  policyHolderId,
  methods,
  premies,
  defaultValues,
  receiptId,
  mode,
  categoryLabel,
}: {
  policyHolderId: number;
  methods: MethodOpt[];
  premies: PremieOpt[];
  defaultValues?: Partial<ReceiptFormValues>;
  receiptId?: number;
  mode: "create" | "edit";
  categoryLabel?: string | null;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<ReceiptFormValues>({
    resolver: zodResolver(receiptSchema),
    defaultValues: {
      policyHolderId,
      amount: 0,
      discount: 0,
      paymentDate: toDateInputValue(new Date()),
      feeYear: new Date().getFullYear(),
      ...defaultValues,
    },
  });

  const onPremieChange = (value: string) => {
    const id = value ? Number(value) : undefined;
    setValue("premieId", id, { shouldDirty: true });
    const premie = premies.find((p) => p.accessId === id);
    if (premie?.premieAmt != null) {
      setValue("amount", premie.premieAmt, { shouldDirty: true });
    }
  };

  const onSubmit = (values: ReceiptFormValues) => {
    setError(null);
    startTransition(async () => {
      const result =
        mode === "edit" && receiptId
          ? await updateReceipt(receiptId, values as Record<string, unknown>)
          : await createReceipt(values as Record<string, unknown>);
      if (!result.ok) {
        setError(result.error ?? "Save failed");
        return;
      }
      router.push(`/policies/${policyHolderId}/payments`);
      router.refresh();
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <input type="hidden" {...register("policyHolderId", { valueAsNumber: true })} />

      <FieldGroup title="Receipt">
        {categoryLabel && (
          <div className="md:col-span-2 rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900">
            Join category: <span className="font-semibold">{categoryLabel}</span>. Premie list is
            limited to this category.
          </div>
        )}
        <FormRow label="Payment date" htmlFor="paymentDate" error={errors.paymentDate?.message}>
          <Input id="paymentDate" type="date" {...register("paymentDate")} />
        </FormRow>
        <FormRow label="Receipt #" htmlFor="receiptNr">
          <Input
            id="receiptNr"
            {...register("receiptNr")}
            placeholder={mode === "create" ? "Auto if blank" : undefined}
          />
        </FormRow>
        <FormRow label="Amount (R)" htmlFor="amount" error={errors.amount?.message}>
          <Input id="amount" type="number" step="0.01" {...register("amount")} />
        </FormRow>
        <FormRow label="Discount" htmlFor="discount">
          <Input id="discount" type="number" step="0.01" {...register("discount")} />
        </FormRow>
        <FormRow label="Payment method" htmlFor="paymentMethodId">
          <Select id="paymentMethodId" {...register("paymentMethodId")}>
            <option value="">—</option>
            {methods.map((m) => (
              <option key={m.accessId} value={m.accessId}>
                {m.name}
              </option>
            ))}
          </Select>
        </FormRow>
        <FormRow label="Premie / fee" htmlFor="premieId">
          <Select
            id="premieId"
            {...register("premieId")}
            onChange={(e) => onPremieChange(e.target.value)}
          >
            <option value="">—</option>
            {premies.map((p) => (
              <option key={p.accessId} value={p.accessId}>
                {p.label}
                {p.premieAmt != null ? ` (R ${p.premieAmt})` : ""}
              </option>
            ))}
          </Select>
        </FormRow>
        <FormRow label="Policy #" htmlFor="policyNo">
          <Input id="policyNo" {...register("policyNo")} />
        </FormRow>
        <FormRow label="Fee year" htmlFor="feeYear">
          <Input id="feeYear" type="number" {...register("feeYear")} />
        </FormRow>
        <FormRow label="Fee month" htmlFor="feeMonth">
          <Select id="feeMonth" {...register("feeMonth")}>
            <option value="">—</option>
            {MONTH_LABELS.map((label, i) => (
              <option key={label} value={i + 1}>
                {label}
              </option>
            ))}
          </Select>
        </FormRow>
        <FormRow label="Notes" htmlFor="notes" className="md:col-span-2">
          <Textarea id="notes" {...register("notes")} />
        </FormRow>
      </FieldGroup>

      {error && <p className="text-sm font-medium text-accent-600">{error}</p>}

      <div className="flex gap-3">
        <Button type="submit" variant="accent" disabled={isPending}>
          {isPending ? "Saving…" : mode === "create" ? "Create receipt" : "Save receipt"}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push(`/policies/${policyHolderId}/payments`)}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
