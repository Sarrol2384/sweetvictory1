"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import {
  addFeesSchema,
  formatMoney,
  MONTH_LABELS,
  type AddFeesFormValues,
} from "@/lib/schema";
import { addPolicyFees } from "@/app/policies/payments-actions";
import { FormRow, Input, Select, Textarea, FieldGroup } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { cn, toDateInputValue } from "@/lib/utils";

type MethodOpt = { accessId: number; name: string };
type PremieOpt = {
  accessId: number;
  label: string;
  premieAmt: number | null;
  premieCode: string | null;
};

export function AddFeesForm({
  policyHolderId,
  methods,
  premies,
  defaultPolicyNo,
  categoryLabel,
}: {
  policyHolderId: number;
  methods: MethodOpt[];
  premies: PremieOpt[];
  defaultPolicyNo?: string | null;
  categoryLabel?: string | null;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [selectedMonths, setSelectedMonths] = useState<number[]>([]);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<AddFeesFormValues>({
    resolver: zodResolver(addFeesSchema),
    defaultValues: {
      policyHolderId,
      amount: 0,
      year: new Date().getFullYear(),
      months: [],
      paymentDate: toDateInputValue(new Date()),
    },
  });

  const amount = Number(watch("amount") || 0);
  const year = watch("year");

  const total = useMemo(
    () => amount * selectedMonths.length,
    [amount, selectedMonths.length],
  );

  const toggleMonth = (month: number) => {
    setSelectedMonths((prev) => {
      const next = prev.includes(month)
        ? prev.filter((m) => m !== month)
        : [...prev, month].sort((a, b) => a - b);
      setValue("months", next, { shouldValidate: true, shouldDirty: true });
      return next;
    });
  };

  const selectAll = () => {
    const all = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    setSelectedMonths(all);
    setValue("months", all, { shouldValidate: true });
  };

  const clearMonths = () => {
    setSelectedMonths([]);
    setValue("months", [], { shouldValidate: true });
  };

  const onPremieChange = (value: string) => {
    const id = Number(value);
    setValue("premieId", id, { shouldValidate: true });
    const premie = premies.find((p) => p.accessId === id);
    if (premie?.premieAmt != null) {
      setValue("amount", premie.premieAmt, { shouldDirty: true });
    }
  };

  const onSubmit = (values: AddFeesFormValues) => {
    setError(null);
    startTransition(async () => {
      const result = await addPolicyFees({
        ...values,
        months: selectedMonths,
      } as Record<string, unknown>);
      if (!result.ok) {
        setError(result.error ?? "Could not add fees");
        return;
      }
      router.push(`/policies/${policyHolderId}/payments`);
      router.refresh();
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <input type="hidden" {...register("policyHolderId", { valueAsNumber: true })} />
      <input type="hidden" {...register("months")} />

      <FieldGroup title="Add fees">
        {categoryLabel && (
          <div className="md:col-span-2 rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900">
            Join category: <span className="font-semibold">{categoryLabel}</span>. Premie options
            are limited to this category (not re-banded by current age).
          </div>
        )}
        {premies.length === 0 && (
          <div className="md:col-span-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            No premie codes for this member&apos;s join category. Set the join category on the
            membership application first.
          </div>
        )}
        <FormRow label="Premie / fee" htmlFor="premieId" error={errors.premieId?.message} className="md:col-span-2">
          <Select id="premieId" defaultValue="" onChange={(e) => onPremieChange(e.target.value)}>
            <option value="" disabled>
              Select premie…
            </option>
            {premies.map((p) => (
              <option key={p.accessId} value={p.accessId}>
                {p.label}
                {p.premieAmt != null ? ` — ${formatMoney(p.premieAmt)}` : ""}
              </option>
            ))}
          </Select>
        </FormRow>
        <FormRow label="Amount per month (R)" htmlFor="amount" error={errors.amount?.message}>
          <Input id="amount" type="number" step="0.01" {...register("amount")} />
        </FormRow>
        <FormRow label="Year" htmlFor="year" error={errors.year?.message}>
          <Input id="year" type="number" {...register("year")} />
        </FormRow>
        <FormRow label="Payment date" htmlFor="paymentDate">
          <Input id="paymentDate" type="date" {...register("paymentDate")} />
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
        <FormRow label="Receipt # (optional)" htmlFor="receiptNr">
          <Input id="receiptNr" {...register("receiptNr")} placeholder="Auto if blank" />
        </FormRow>
        <FormRow label="Notes" htmlFor="notes" className="md:col-span-2">
          <Textarea
            id="notes"
            {...register("notes")}
            placeholder={defaultPolicyNo ? `Policy ${defaultPolicyNo}` : undefined}
          />
        </FormRow>
      </FieldGroup>

      <section className="rounded-xl border border-brand-100 bg-white p-5 shadow-card">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-serif text-base font-semibold text-accent-600">
            Months for {year || "—"}
          </h3>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={selectAll}>
              All months
            </Button>
            <Button type="button" variant="ghost" onClick={clearMonths}>
              Clear
            </Button>
          </div>
        </div>
        {errors.months?.message && (
          <p className="mb-2 text-xs font-medium text-accent-600">{errors.months.message}</p>
        )}
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
          {MONTH_LABELS.map((label, i) => {
            const month = i + 1;
            const on = selectedMonths.includes(month);
            return (
              <button
                key={label}
                type="button"
                onClick={() => toggleMonth(month)}
                className={cn(
                  "rounded-lg border px-3 py-3 text-sm font-semibold transition",
                  on
                    ? "border-accent-500 bg-accent-500 text-white"
                    : "border-brand-200 bg-white text-brand-700 hover:bg-brand-50",
                )}
              >
                {label}
              </button>
            );
          })}
        </div>
        <p className="mt-4 text-sm text-brand-600">
          {selectedMonths.length} month{selectedMonths.length === 1 ? "" : "s"} ×{" "}
          {formatMoney(amount)} = <span className="font-semibold">{formatMoney(total)}</span>
        </p>
      </section>

      {error && <p className="text-sm font-medium text-accent-600">{error}</p>}

      <div className="flex gap-3">
        <Button type="submit" variant="accent" disabled={isPending || selectedMonths.length === 0}>
          {isPending ? "Adding…" : "Add selected fees"}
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
