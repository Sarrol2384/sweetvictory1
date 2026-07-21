"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { deceasedSchema, type DeceasedFormValues } from "@/lib/schema";
import { createDeceased, updateDeceased } from "@/app/actions";
import { FormRow, Input, Select, Textarea, FieldGroup } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { ageFromIdAndDeath } from "@/lib/utils";

type Lookups = {
  undertakers: string[];
  agents: string[];
  collectPlaces: string[];
};

export function DeceasedForm({
  lookups,
  defaultValues,
  deceasedId,
  tagNo,
}: {
  lookups: Lookups;
  defaultValues?: Partial<DeceasedFormValues>;
  deceasedId?: number;
  tagNo?: number | "New";
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<DeceasedFormValues>({
    resolver: zodResolver(deceasedSchema),
    defaultValues: {
      gender: "UNKNOWN",
      abridgedDeathCert: false,
      cremationOnly: false,
      ...defaultValues,
    },
  });

  const idOrBirthCert = watch("idOrBirthCert");
  const dateDeceased = watch("dateDeceased");

  useEffect(() => {
    const age = ageFromIdAndDeath(idOrBirthCert, dateDeceased);
    if (age == null) return;
    setValue("ageAtDeath", age, { shouldDirty: true, shouldValidate: true });
  }, [idOrBirthCert, dateDeceased, setValue]);

  const onSubmit = (values: DeceasedFormValues) => {
    setServerError(null);
    startTransition(async () => {
      const result = deceasedId
        ? await updateDeceased(deceasedId, values as Record<string, unknown>)
        : await createDeceased(values as Record<string, unknown>);
      if (!result.ok) {
        setServerError(result.error ?? "Something went wrong");
        return;
      }
      router.push(`/deceased/${result.id}`);
      router.refresh();
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="flex items-center gap-3 rounded-xl bg-brand-800 px-5 py-3 text-white">
        <span className="text-sm font-medium text-brand-200">Tag No</span>
        <span className="rounded-md bg-amber-400 px-3 py-1 font-mono text-lg font-bold text-brand-900">
          {tagNo ?? "New"}
        </span>
        <span className="ml-auto text-sm text-brand-300">
          {deceasedId ? "View / Change Deceased Details" : "Add Deceased Details"}
        </span>
      </div>

      <FieldGroup title="Identity">
        <FormRow label="Full Names" htmlFor="fullNames" error={errors.fullNames?.message} className="md:col-span-2">
          <Input id="fullNames" {...register("fullNames")} placeholder="e.g. Ronald Arthur Cleophas" />
        </FormRow>
        <FormRow label="ID / Birth Cert #" htmlFor="idOrBirthCert" error={errors.idOrBirthCert?.message}>
          <Input id="idOrBirthCert" {...register("idOrBirthCert")} placeholder="13-digit ID number" />
        </FormRow>
        <FormRow label="Gender" htmlFor="gender">
          <Select id="gender" {...register("gender")}>
            <option value="MALE">Male</option>
            <option value="FEMALE">Female</option>
            <option value="UNKNOWN">Unknown</option>
          </Select>
        </FormRow>
        <FormRow label="Date Deceased" htmlFor="dateDeceased">
          <Input id="dateDeceased" type="date" {...register("dateDeceased")} />
        </FormRow>
        <FormRow label="Age at Death" htmlFor="ageAtDeath">
          <Input id="ageAtDeath" type="number" {...register("ageAtDeath")} placeholder="Auto from ID if blank" />
        </FormRow>
        <FormRow label="Cause of Death" htmlFor="causeOfDeath">
          <Input id="causeOfDeath" {...register("causeOfDeath")} />
        </FormRow>
        <FormRow label="Marital Status" htmlFor="maritalStatus">
          <Select id="maritalStatus" {...register("maritalStatus")}>
            <option value="">-</option>
            <option value="Single">Single</option>
            <option value="Married">Married</option>
            <option value="Widowed">Widowed</option>
            <option value="Divorced">Divorced</option>
          </Select>
        </FormRow>
      </FieldGroup>

      <FieldGroup title="Collection & Location">
        <FormRow label="Collect Place" htmlFor="collectPlace">
          <Select id="collectPlace" {...register("collectPlace")}>
            <option value="">Unknown</option>
            {lookups.collectPlaces.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </FormRow>
        <FormRow label="Shelf Nr" htmlFor="shelfNr">
          <Input id="shelfNr" {...register("shelfNr")} placeholder="e.g. A12" />
        </FormRow>
        <FormRow label="Street Address" htmlFor="streetAddress" className="md:col-span-2">
          <Input id="streetAddress" {...register("streetAddress")} />
        </FormRow>
        <FormRow label="Area" htmlFor="area">
          <Input id="area" {...register("area")} />
        </FormRow>
        <FormRow label="Property with Body" htmlFor="propertyWithBody">
          <Input id="propertyWithBody" {...register("propertyWithBody")} placeholder="None" />
        </FormRow>
      </FieldGroup>

      <FieldGroup title="Undertaker & Agent">
        <FormRow label="Removal Done By" htmlFor="removalDoneBy">
          <Input id="removalDoneBy" {...register("removalDoneBy")} list="undertaker-list" />
        </FormRow>
        <FormRow label="Agent" htmlFor="agent">
          <Input id="agent" {...register("agent")} list="agent-list" />
        </FormRow>
        <FormRow label="Responsible Undertaker" htmlFor="responsibleUndertaker" className="md:col-span-2">
          <Input id="responsibleUndertaker" {...register("responsibleUndertaker")} list="undertaker-list" />
        </FormRow>
        <datalist id="undertaker-list">
          {lookups.undertakers.map((u) => (
            <option key={u} value={u} />
          ))}
        </datalist>
        <datalist id="agent-list">
          {lookups.agents.map((a) => (
            <option key={a} value={a} />
          ))}
        </datalist>
      </FieldGroup>

      <FieldGroup title="Certificates & References">
        <FormRow label="WC Nr" htmlFor="wcNr">
          <Input id="wcNr" {...register("wcNr")} placeholder="N/A" />
        </FormRow>
        <FormRow label="Death Cert #" htmlFor="deathCertNr">
          <Input id="deathCertNr" {...register("deathCertNr")} />
        </FormRow>
        <FormRow label="Burial Order #" htmlFor="burialOrderNr">
          <Input id="burialOrderNr" {...register("burialOrderNr")} />
        </FormRow>
        <FormRow label="Notice of Death (BI #)" htmlFor="noticeOfDeathBI">
          <Input id="noticeOfDeathBI" {...register("noticeOfDeathBI")} />
        </FormRow>
        <label className="flex items-center gap-2 text-sm font-medium text-brand-700">
          <input type="checkbox" className="h-4 w-4 rounded border-brand-300" {...register("abridgedDeathCert")} />
          Abridged Death Certificate
        </label>
        <label className="flex items-center gap-2 text-sm font-medium text-brand-700">
          <input type="checkbox" className="h-4 w-4 rounded border-brand-300" {...register("cremationOnly")} />
          Cremation Only
        </label>
      </FieldGroup>

      <FieldGroup title="Next of Kin">
        <FormRow label="Name" htmlFor="nokName">
          <Input id="nokName" {...register("nokName")} />
        </FormRow>
        <FormRow label="Relation" htmlFor="nokRelation">
          <Input id="nokRelation" {...register("nokRelation")} placeholder="e.g. Spouse" />
        </FormRow>
        <FormRow label="ID Nr" htmlFor="nokIdNr">
          <Input id="nokIdNr" {...register("nokIdNr")} />
        </FormRow>
        <FormRow label="Contact Tel" htmlFor="nokContactTel">
          <Input id="nokContactTel" {...register("nokContactTel")} />
        </FormRow>
        <FormRow label="Address" htmlFor="nokAddress" className="md:col-span-2">
          <Input id="nokAddress" {...register("nokAddress")} />
        </FormRow>
      </FieldGroup>

      <FieldGroup title="Booked In, Funeral & Notes">
        <FormRow label="Booked In By" htmlFor="bookedInBy">
          <Input id="bookedInBy" {...register("bookedInBy")} placeholder="e.g. Victor Petersen" />
        </FormRow>
        <FormRow label="Booked In Date" htmlFor="bookedInDate">
          <Input id="bookedInDate" type="date" {...register("bookedInDate")} />
        </FormRow>
        <FormRow label="Funeral Date" htmlFor="funeralDate">
          <Input id="funeralDate" type="date" {...register("funeralDate")} />
        </FormRow>
        <FormRow label="Notes" htmlFor="notes" className="md:col-span-2">
          <Textarea id="notes" {...register("notes")} />
        </FormRow>
      </FieldGroup>

      {serverError && (
        <p className="rounded-lg bg-accent-50 px-4 py-3 text-sm font-medium text-accent-700">
          {serverError}
        </p>
      )}

      <div className="flex items-center gap-3">
        <Button type="submit" variant="accent" disabled={isPending}>
          {isPending ? "Saving..." : deceasedId ? "Save Changes" : "Create Record"}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.back()} disabled={isPending}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
