"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { bookOutSchema, type BookOutFormValues } from "@/lib/schema";
import { bookOut } from "@/app/actions";
import { FormRow, Input, Textarea } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";

export function BookOutForm({
  deceasedId,
  defaults,
}: {
  deceasedId: number;
  defaults: Partial<BookOutFormValues>;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<BookOutFormValues>({
    resolver: zodResolver(bookOutSchema),
    defaultValues: {
      deceasedId,
      dispatched: false,
      bookOutForCremation: false,
      ...defaults,
    },
  });

  const onSubmit = (values: BookOutFormValues) => {
    setServerError(null);
    startTransition(async () => {
      const result = await bookOut(values as Record<string, unknown>);
      if (!result.ok) {
        setServerError(result.error ?? "Something went wrong");
        return;
      }
      router.push(`/deceased/${deceasedId}`);
      router.refresh();
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <input type="hidden" {...register("deceasedId")} />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <FormRow label="Company / Undertaker" htmlFor="companyUndertaker" className="md:col-span-2">
          <Input id="companyUndertaker" {...register("companyUndertaker")} />
        </FormRow>
        <FormRow label="Booked In On" htmlFor="bookedInOn">
          <Input id="bookedInOn" type="date" {...register("bookedInOn")} />
        </FormRow>
        <FormRow label="Booked Out On" htmlFor="bookedOutOn" error={errors.bookedOutOn?.message}>
          <Input id="bookedOutOn" type="date" {...register("bookedOutOn")} />
        </FormRow>
        <FormRow label="Booked Out By" htmlFor="bookedOutBy">
          <Input id="bookedOutBy" {...register("bookedOutBy")} placeholder="e.g. Victor Petersen" />
        </FormRow>
        <FormRow label="Company Rep" htmlFor="companyRep">
          <Input id="companyRep" {...register("companyRep")} />
        </FormRow>
        <FormRow label="Contact Nr" htmlFor="contactNr">
          <Input id="contactNr" {...register("contactNr")} />
        </FormRow>
        <FormRow label="Vehicle Reg Nr" htmlFor="vehicleRegNr">
          <Input id="vehicleRegNr" {...register("vehicleRegNr")} />
        </FormRow>
        <label className="flex items-center gap-2 text-sm font-medium text-brand-700">
          <input type="checkbox" className="h-4 w-4 rounded border-brand-300" {...register("dispatched")} />
          Dispatched
        </label>
        <label className="flex items-center gap-2 text-sm font-medium text-brand-700">
          <input type="checkbox" className="h-4 w-4 rounded border-brand-300" {...register("bookOutForCremation")} />
          Book Out for Cremation
        </label>
        <FormRow label="Notes" htmlFor="notes" className="md:col-span-2">
          <Textarea id="notes" {...register("notes")} />
        </FormRow>
      </div>

      {serverError && (
        <p className="rounded-lg bg-accent-50 px-4 py-3 text-sm font-medium text-accent-700">
          {serverError}
        </p>
      )}

      <div className="flex items-center gap-3">
        <Button type="submit" variant="accent" disabled={isPending}>
          {isPending ? "Booking out..." : "Confirm Book Out"}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.back()} disabled={isPending}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
