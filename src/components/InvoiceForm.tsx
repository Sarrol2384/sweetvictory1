"use client";

import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { formatMoney, invoiceSchema, type InvoiceFormValues } from "@/lib/schema";
import { createInvoice } from "@/app/invoices/actions";
import { FormRow, Input, Select, Textarea, FieldGroup } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { toDateInputValue } from "@/lib/utils";

type DeceasedOpt = { id: number; label: string };
type CustomerOpt = { accessId: number; label: string };
type ItemOpt = { accessId: number; label: string; cost: number | null };

export function InvoiceForm({
  deceasedOptions,
  customers,
  items,
  defaultDeceasedId,
}: {
  deceasedOptions: DeceasedOpt[];
  customers: CustomerOpt[];
  items: ItemOpt[];
  defaultDeceasedId?: number;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<InvoiceFormValues>({
    resolver: zodResolver(invoiceSchema),
    defaultValues: {
      deceasedId: defaultDeceasedId,
      invoiceDate: toDateInputValue(new Date()),
      dueDate: "",
      customerId: undefined,
      removalBy: "",
      notes: "",
      lines: [{ itemId: undefined, quantity: 1, unitPrice: 0, discount: 0, tax: 0, notes: "" }],
    },
  });

  const lines = useFieldArray({ control, name: "lines" });
  const watchedLines = watch("lines") ?? [];

  const total = useMemo(() => {
    return watchedLines.reduce((sum, line) => {
      const qty = Number(line.quantity) || 0;
      const price = Number(line.unitPrice) || 0;
      const discount = Number(line.discount) || 0;
      const tax = Number(line.tax) || 0;
      return sum + Math.max(0, qty * price - discount + tax);
    }, 0);
  }, [watchedLines]);

  const onItemChange = (index: number, value: string) => {
    const id = value ? Number(value) : undefined;
    setValue(`lines.${index}.itemId`, id, { shouldDirty: true });
    const item = items.find((i) => i.accessId === id);
    if (item?.cost != null) {
      setValue(`lines.${index}.unitPrice`, item.cost, { shouldDirty: true });
    }
  };

  const onSubmit = (values: InvoiceFormValues) => {
    setError(null);
    startTransition(async () => {
      const result = await createInvoice(values as Record<string, unknown>);
      if (!result.ok) {
        setError(result.error ?? "Could not create invoice");
        return;
      }
      router.push(`/invoices/${result.id}`);
      router.refresh();
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <FieldGroup title="Invoice header">
        <FormRow
          label="Deceased / tag"
          htmlFor="deceasedId"
          error={errors.deceasedId?.message}
          className="md:col-span-2"
        >
          <Select id="deceasedId" {...register("deceasedId")}>
            <option value="">Select deceased…</option>
            {deceasedOptions.map((d) => (
              <option key={d.id} value={d.id}>
                {d.label}
              </option>
            ))}
          </Select>
        </FormRow>
        <FormRow label="Invoice date" htmlFor="invoiceDate" error={errors.invoiceDate?.message}>
          <Input id="invoiceDate" type="date" {...register("invoiceDate")} />
        </FormRow>
        <FormRow label="Due date" htmlFor="dueDate">
          <Input id="dueDate" type="date" {...register("dueDate")} />
        </FormRow>
        <FormRow label="Customer / undertaker" htmlFor="customerId">
          <Select id="customerId" {...register("customerId")}>
            <option value="">—</option>
            {customers.map((c) => (
              <option key={c.accessId} value={c.accessId}>
                {c.label}
              </option>
            ))}
          </Select>
        </FormRow>
        <FormRow label="Removal by" htmlFor="removalBy">
          <Input id="removalBy" {...register("removalBy")} />
        </FormRow>
        <FormRow label="Notes" htmlFor="notes" className="md:col-span-2">
          <Textarea id="notes" {...register("notes")} />
        </FormRow>
      </FieldGroup>

      <section className="rounded-xl border border-brand-100 bg-white p-5 shadow-card">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-serif text-base font-semibold text-accent-600">Line items</h3>
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              lines.append({
                itemId: undefined,
                quantity: 1,
                unitPrice: 0,
                discount: 0,
                tax: 0,
                notes: "",
              })
            }
          >
            + Add line
          </Button>
        </div>
        {errors.lines?.message && (
          <p className="mb-3 text-xs font-medium text-accent-600">{errors.lines.message}</p>
        )}
        <div className="space-y-4">
          {lines.fields.map((field, index) => (
            <div
              key={field.id}
              className="grid grid-cols-1 gap-3 rounded-lg border border-brand-100 p-4 md:grid-cols-6"
            >
              <FormRow label="Item / service" htmlFor={`lines.${index}.itemId`} className="md:col-span-3">
                <Select
                  id={`lines.${index}.itemId`}
                  {...register(`lines.${index}.itemId`)}
                  onChange={(e) => onItemChange(index, e.target.value)}
                >
                  <option value="">Select item…</option>
                  {items.map((item) => (
                    <option key={item.accessId} value={item.accessId}>
                      {item.label}
                    </option>
                  ))}
                </Select>
              </FormRow>
              <FormRow label="Qty" htmlFor={`lines.${index}.quantity`}>
                <Input
                  id={`lines.${index}.quantity`}
                  type="number"
                  step="0.01"
                  {...register(`lines.${index}.quantity`)}
                />
              </FormRow>
              <FormRow label="Unit price" htmlFor={`lines.${index}.unitPrice`}>
                <Input
                  id={`lines.${index}.unitPrice`}
                  type="number"
                  step="0.01"
                  {...register(`lines.${index}.unitPrice`)}
                />
              </FormRow>
              <FormRow label="Discount" htmlFor={`lines.${index}.discount`}>
                <Input
                  id={`lines.${index}.discount`}
                  type="number"
                  step="0.01"
                  {...register(`lines.${index}.discount`)}
                />
              </FormRow>
              <div className="md:col-span-6 flex justify-between">
                <Button
                  type="button"
                  variant="ghost"
                  className="text-accent-600"
                  onClick={() => lines.remove(index)}
                  disabled={lines.fields.length === 1}
                >
                  Remove line
                </Button>
              </div>
            </div>
          ))}
        </div>
        <p className="mt-4 text-sm font-semibold text-brand-800">Total: {formatMoney(total)}</p>
      </section>

      {error && <p className="text-sm font-medium text-accent-600">{error}</p>}

      <div className="flex gap-3">
        <Button type="submit" variant="accent" disabled={isPending}>
          {isPending ? "Creating…" : "Create invoice"}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.push("/invoices")}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
