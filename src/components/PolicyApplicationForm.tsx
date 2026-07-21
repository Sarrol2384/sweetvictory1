"use client";

import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import {
  policyApplicationSchema,
  policyStatusLabel,
  type PolicyApplicationFormValues,
} from "@/lib/schema";
import {
  approvePolicyApplication,
  createPolicyApplication,
  suggestPolicyDefaultsForAgent,
  updatePolicyApplication,
} from "@/app/policies/actions";
import { FormRow, Input, Select, Textarea, FieldGroup } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import {
  addMonths,
  cn,
  dependantAgeAlert,
  eldestMemberViolation,
  formatDateShort,
  POLICY_WAITING_MONTHS,
  resolveAge,
  toDateInputValue,
} from "@/lib/utils";

type AgentOpt = {
  accessId: number;
  label: string;
  area?: string | null;
  company?: string | null;
  refCode?: string | null;
};
type BranchOpt = { accessId: number; name: string };
type CategoryOpt = {
  code: string;
  name: string;
  ageGroup: string | null;
  catCode?: string | null;
};

const TABS = [
  { id: "main", label: "Main Member" },
  { id: "spouse", label: "Spouse" },
  { id: "dependants", label: "Dependants" },
  { id: "beneficiaries", label: "Beneficiaries" },
  { id: "policy", label: "Policy Info" },
] as const;

type TabId = (typeof TABS)[number]["id"];

const emptySpouse = {
  firstNames: "",
  surname: "",
  idNr: "",
  dateOfBirth: "",
  relationship: "Spouse",
  address: "",
  city: "",
  postalCode: "",
  province: "",
  homeTel: "",
  workTel: "",
  cell: "",
  email: "",
  age: undefined as number | undefined,
  status: "",
  notes: "",
};

const emptyDependant = {
  firstName: "",
  surname: "",
  idNr: "",
  dateOfBirth: "",
  age: undefined as number | undefined,
  status: "",
  student: false,
  notes: "",
};

const emptyBeneficiary = {
  firstNames: "",
  surname: "",
  idNr: "",
  dateOfBirth: "",
  address: "",
  city: "",
  postalCode: "",
  province: "",
  homeTel: "",
  cellNr: "",
  workTel: "",
  email: "",
  occupation: "",
  age: undefined as number | undefined,
  status: "",
  notes: "",
};

function RuleBanner({
  tone,
  children,
}: {
  tone: "info" | "warn" | "error";
  children: React.ReactNode;
}) {
  const styles = {
    info: "border-sky-200 bg-sky-50 text-sky-900",
    warn: "border-amber-200 bg-amber-50 text-amber-900",
    error: "border-accent-200 bg-accent-50 text-accent-800",
  };
  return (
    <div className={`rounded-lg border px-4 py-3 text-sm ${styles[tone]}`}>{children}</div>
  );
}

export function PolicyApplicationForm({
  agents,
  branches,
  categories = [],
  defaultValues,
  policyHolderId,
  mode,
}: {
  agents: AgentOpt[];
  branches: BranchOpt[];
  categories?: CategoryOpt[];
  defaultValues?: Partial<PolicyApplicationFormValues>;
  policyHolderId?: number;
  mode: "create" | "edit";
}) {
  const router = useRouter();
  const [tab, setTab] = useState<TabId>("main");
  const [isPending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<PolicyApplicationFormValues>({
    resolver: zodResolver(policyApplicationSchema),
    defaultValues: {
      firstNames: "",
      surname: "",
      status: mode === "create" ? "Temporary" : "1",
      spouses: [],
      dependants: [],
      beneficiaries: [],
      ...defaultValues,
    },
  });

  const spouses = useFieldArray({ control, name: "spouses" });
  const dependants = useFieldArray({ control, name: "dependants" });
  const beneficiaries = useFieldArray({ control, name: "beneficiaries" });

  const currentStatus = watch("status");
  const isTemporary = currentStatus === "Temporary";
  const watched = watch();
  const lockedCategory = mode === "edit";

  const categoryLabel = useMemo(() => {
    const code = String(watched.category ?? "");
    const cat = categories.find((c) => c.code === code);
    if (!cat) return code || "—";
    return `${cat.name}${cat.ageGroup ? ` (${cat.ageGroup})` : ""}`;
  }, [categories, watched.category]);

  useEffect(() => {
    const age = resolveAge({
      dateOfBirth: watched.dateOfBirth,
      idNr: watched.idNr,
    });
    if (age == null) return;
    if (Number(watched.age) === age) return;
    setValue("age", age, { shouldDirty: true });
  }, [watched.dateOfBirth, watched.idNr, watched.age, setValue]);

  // New applications only: suggest join category from age at entry.
  // Once saved, the member stays in that category for life.
  useEffect(() => {
    if (mode !== "create" || categories.length === 0) return;
    if (watched.category) return;
    const age = resolveAge({
      dateOfBirth: watched.dateOfBirth,
      idNr: watched.idNr,
      age: typeof watched.age === "number" ? watched.age : Number(watched.age) || null,
    });
    if (age == null) return;
    for (const c of categories) {
      if (!c.ageGroup) continue;
      const m = c.ageGroup.match(/(\d+)\s*-\s*(\d+)/);
      if (!m) continue;
      const start = parseInt(m[1], 10);
      const end = parseInt(m[2], 10);
      if (age >= start && age <= end) {
        setValue("category", c.code, { shouldDirty: true });
        break;
      }
    }
  }, [
    mode,
    categories,
    watched.dateOfBirth,
    watched.idNr,
    watched.age,
    watched.category,
    setValue,
  ]);

  useEffect(() => {
    (watched.spouses ?? []).forEach((s, i) => {
      const age = resolveAge({ dateOfBirth: s.dateOfBirth, idNr: s.idNr });
      if (age == null) return;
      if (Number(s.age) === age) return;
      setValue(`spouses.${i}.age`, age, { shouldDirty: true });
    });
  }, [watched.spouses, setValue]);

  useEffect(() => {
    (watched.dependants ?? []).forEach((d, i) => {
      const age = resolveAge({ dateOfBirth: d.dateOfBirth, idNr: d.idNr });
      if (age == null) return;
      if (Number(d.age) === age) return;
      setValue(`dependants.${i}.age`, age, { shouldDirty: true });
    });
  }, [watched.dependants, setValue]);

  useEffect(() => {
    const entry = watched.entryDate;
    if (!entry) return;
    const suggested = toDateInputValue(addMonths(entry, POLICY_WAITING_MONTHS));
    if (mode === "create") {
      if (watched.coverStart !== suggested) {
        setValue("coverStart", suggested, { shouldDirty: true });
      }
      return;
    }
    if (!watched.coverStart) {
      setValue("coverStart", suggested, { shouldDirty: true });
    }
  }, [watched.entryDate, watched.coverStart, mode, setValue]);

  // Selecting an agent fills branch / scheme / next SVF + agent policy numbers.
  useEffect(() => {
    if (mode !== "create") return;
    const raw = watched.agentId;
    const agentId = typeof raw === "number" ? raw : Number(raw);
    if (!Number.isFinite(agentId) || agentId <= 0) return;

    const agent = agents.find((a) => a.accessId === agentId);
    if (agent?.area) {
      setValue("branch", String(agent.area), { shouldDirty: true });
    }
    if (agent?.company) {
      setValue("schemeCode", String(agent.company), { shouldDirty: true });
    }

    let cancelled = false;
    void (async () => {
      const suggested = await suggestPolicyDefaultsForAgent(
        agentId,
        watched.category ? String(watched.category) : null,
      );
      if (cancelled || !suggested.ok) return;
      if (suggested.branch) setValue("branch", suggested.branch, { shouldDirty: true });
      if (suggested.schemeCode) setValue("schemeCode", suggested.schemeCode, { shouldDirty: true });
      if (suggested.svfPolNr) setValue("svfPolNr", suggested.svfPolNr, { shouldDirty: true });
      if (suggested.agentPolNr) setValue("agentPolNr", suggested.agentPolNr, { shouldDirty: true });
    })();

    return () => {
      cancelled = true;
    };
    // Only re-run when agent (or category for SVF prefix) changes — not on every keystroke.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, watched.agentId, watched.category, agents, setValue]);

  const eldestWarning = useMemo(() => {
    return eldestMemberViolation([
      {
        role: "main",
        name: [watched.firstNames, watched.surname].filter(Boolean).join(" "),
        age: resolveAge({
          dateOfBirth: watched.dateOfBirth,
          idNr: watched.idNr,
          age: typeof watched.age === "number" ? watched.age : Number(watched.age) || null,
        }),
      },
      ...(watched.spouses ?? []).map((s) => ({
        role: "spouse",
        name: [s.firstNames, s.surname].filter(Boolean).join(" ") || "Spouse",
        age: resolveAge({
          dateOfBirth: s.dateOfBirth,
          idNr: s.idNr,
          age: typeof s.age === "number" ? s.age : Number(s.age) || null,
        }),
      })),
      ...(watched.dependants ?? []).map((d) => ({
        role: "dependant",
        name: [d.firstName, d.surname].filter(Boolean).join(" ") || "Dependant",
        age: resolveAge({
          dateOfBirth: d.dateOfBirth,
          idNr: d.idNr,
          age: typeof d.age === "number" ? d.age : Number(d.age) || null,
        }),
      })),
    ]);
  }, [watched]);

  const dependantAlerts = useMemo(() => {
    return (watched.dependants ?? []).map((d) =>
      dependantAgeAlert({
        dateOfBirth: d.dateOfBirth,
        idNr: d.idNr,
        age: typeof d.age === "number" ? d.age : Number(d.age) || null,
        name: [d.firstName, d.surname].filter(Boolean).join(" "),
      }),
    );
  }, [watched.dependants]);

  const waitingNote = useMemo(() => {
    if (!watched.entryDate) {
      return `New applications have a ${POLICY_WAITING_MONTHS}-month waiting period before cover starts.`;
    }
    const cover = watched.coverStart
      ? formatDateShort(watched.coverStart)
      : formatDateShort(addMonths(watched.entryDate, POLICY_WAITING_MONTHS));
    return `${POLICY_WAITING_MONTHS}-month waiting period from entry (${formatDateShort(watched.entryDate)}) — cover starts ${cover}.`;
  }, [watched.entryDate, watched.coverStart]);

  const onSubmit = (values: PolicyApplicationFormValues) => {
    setServerError(null);
    setSavedMsg(null);
    startTransition(async () => {
      const result =
        mode === "edit" && policyHolderId
          ? await updatePolicyApplication(policyHolderId, values as Record<string, unknown>)
          : await createPolicyApplication(values as Record<string, unknown>);
      if (!result.ok) {
        setServerError(result.error ?? "Something went wrong");
        return;
      }
      if (mode === "create" && result.id) {
        router.push(`/policies/${result.id}`);
        router.refresh();
        return;
      }
      setSavedMsg("Saved");
      router.refresh();
    });
  };

  const onApprove = () => {
    if (!policyHolderId) return;
    setServerError(null);
    startTransition(async () => {
      const result = await approvePolicyApplication(policyHolderId);
      if (!result.ok) {
        setServerError(result.error ?? "Could not approve");
        return;
      }
      setSavedMsg("Marked as approved");
      setValue("status", "1");
      router.refresh();
    });
  };

  const onInvalid = () => {
    const identityKeys = [
      "firstNames",
      "surname",
      "idNr",
      "dateOfBirth",
      "age",
      "occupation",
      "nationality",
      "birthCountry",
      "resideCountry",
      "fundSource",
      "cellNr",
    ] as const;
    const identityHit = identityKeys.find((k) => errors[k]?.message);
    if (identityHit) {
      setTab("main");
      setServerError(String(errors[identityHit]?.message ?? "Please complete Identity fields"));
      return;
    }
    const depErr = errors.dependants?.find?.((d) => d?.age?.message)?.age?.message;
    const msg =
      errors.dateOfBirth?.message ||
      errors.firstNames?.message ||
      errors.surname?.message ||
      depErr ||
      "Please fix the highlighted issues";
    setServerError(typeof msg === "string" ? msg : "Please fix the highlighted issues");
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit, onInvalid)}
      className="flex min-h-0 flex-1 flex-col gap-4"
    >
      <div className="flex shrink-0 flex-wrap items-center gap-3 rounded-xl bg-brand-800 px-5 py-3 text-white">
        <div>
          <div className="text-xs font-medium uppercase tracking-wide text-brand-300">
            Application for Membership
          </div>
          <div className="font-serif text-lg font-semibold">
            {mode === "create" ? "New temporary application" : "Edit membership"}
          </div>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <Badge tone={isTemporary ? "amber" : "green"}>
            {policyStatusLabel(currentStatus as string)}
          </Badge>
          {mode === "edit" && isTemporary && (
            <Button type="button" variant="accent" disabled={isPending} onClick={onApprove}>
              Mark as approved
            </Button>
          )}
          <Button type="submit" variant="accent" disabled={isPending}>
            {isPending ? "Saving…" : mode === "create" ? "Create application" : "Save changes"}
          </Button>
        </div>
      </div>

      <div className="shrink-0 space-y-2">
        <RuleBanner tone="info">{waitingNote}</RuleBanner>
        {eldestWarning && <RuleBanner tone="error">{eldestWarning}</RuleBanner>}
        {dependantAlerts.map(
          (alert, i) =>
            alert && (
              <RuleBanner key={`dep-alert-${i}`} tone={alert.level === "off" ? "error" : "warn"}>
                {alert.message}
              </RuleBanner>
            ),
        )}
        {(serverError || savedMsg) && (
          <p className={cn("text-sm font-medium", serverError ? "text-accent-600" : "text-emerald-700")}>
            {serverError ?? savedMsg}
          </p>
        )}
        {errors.dateOfBirth?.message && (
          <p className="text-sm font-medium text-accent-600">{errors.dateOfBirth.message}</p>
        )}
      </div>

      <div className="flex shrink-0 flex-wrap gap-1 border-b border-brand-100 pb-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn(
              "rounded-t-lg px-4 py-2 text-sm font-semibold transition-colors",
              tab === t.id
                ? "bg-white text-accent-600 shadow-sm ring-1 ring-brand-100"
                : "text-brand-500 hover:bg-brand-50 hover:text-brand-700",
            )}
          >
            {t.label}
            {t.id === "spouse" && spouses.fields.length > 0 ? ` (${spouses.fields.length})` : ""}
            {t.id === "dependants" && dependants.fields.length > 0
              ? ` (${dependants.fields.length})`
              : ""}
            {t.id === "beneficiaries" && beneficiaries.fields.length > 0
              ? ` (${beneficiaries.fields.length})`
              : ""}
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto pb-8">
        {tab === "main" && (
          <div className="space-y-5">
            <FieldGroup title="Identity">
              <FormRow
                label="First names"
                htmlFor="firstNames"
                required
                error={errors.firstNames?.message}
              >
                <Input id="firstNames" {...register("firstNames")} />
              </FormRow>
              <FormRow label="Surname" htmlFor="surname" required error={errors.surname?.message}>
                <Input id="surname" {...register("surname")} />
              </FormRow>
              <FormRow label="ID number" htmlFor="idNr" required error={errors.idNr?.message}>
                <Input id="idNr" {...register("idNr")} />
              </FormRow>
              <FormRow
                label="Date of birth"
                htmlFor="dateOfBirth"
                required
                error={errors.dateOfBirth?.message}
              >
                <Input id="dateOfBirth" type="date" {...register("dateOfBirth")} />
              </FormRow>
              <FormRow label="Age" htmlFor="age" required error={errors.age?.message}>
                <Input id="age" type="number" {...register("age")} />
              </FormRow>
              <FormRow
                label="Occupation"
                htmlFor="occupation"
                required
                error={errors.occupation?.message}
              >
                <Input id="occupation" {...register("occupation")} />
              </FormRow>
              <FormRow
                label="Nationality"
                htmlFor="nationality"
                required
                error={errors.nationality?.message}
              >
                <Input id="nationality" {...register("nationality")} />
              </FormRow>
              <FormRow
                label="Country of birth"
                htmlFor="birthCountry"
                required
                error={errors.birthCountry?.message}
              >
                <Input id="birthCountry" {...register("birthCountry")} />
              </FormRow>
              <FormRow
                label="Country of residence"
                htmlFor="resideCountry"
                required
                error={errors.resideCountry?.message}
              >
                <Input id="resideCountry" {...register("resideCountry")} />
              </FormRow>
              <FormRow
                label="Source of funds"
                htmlFor="fundSource"
                required
                error={errors.fundSource?.message}
              >
                <Input id="fundSource" {...register("fundSource")} />
              </FormRow>
            </FieldGroup>

            <FieldGroup title="Address & contact">
              <FormRow label="Street address" htmlFor="address" className="md:col-span-2">
                <Input id="address" {...register("address")} />
              </FormRow>
              <FormRow label="City / town" htmlFor="city">
                <Input id="city" {...register("city")} />
              </FormRow>
              <FormRow label="Postal code" htmlFor="postalCode">
                <Input id="postalCode" {...register("postalCode")} />
              </FormRow>
              <FormRow label="Province" htmlFor="province">
                <Input id="province" {...register("province")} />
              </FormRow>
              <FormRow
                label="Cell / contact number"
                htmlFor="cellNr"
                required
                error={errors.cellNr?.message}
              >
                <Input
                  id="cellNr"
                  {...register("cellNr")}
                  placeholder="Cell, or any number where they can be reached"
                />
                <p className="mt-1 text-xs text-brand-400">
                  Required. If they have no cell, enter another contact number.
                </p>
              </FormRow>
              <FormRow label="Tel (H)" htmlFor="homeTel">
                <Input id="homeTel" {...register("homeTel")} />
              </FormRow>
              <FormRow label="Tel (W)" htmlFor="workTel">
                <Input id="workTel" {...register("workTel")} />
              </FormRow>
              <FormRow label="Email" htmlFor="email">
                <Input id="email" type="email" {...register("email")} />
              </FormRow>
              <FormRow label="Notes" htmlFor="notes" className="md:col-span-2">
                <Textarea id="notes" {...register("notes")} />
              </FormRow>
            </FieldGroup>
          </div>
        )}

        {tab === "spouse" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-brand-500">
                Spouse must be younger than or the same age as the main member.
              </p>
              <Button type="button" variant="outline" onClick={() => spouses.append({ ...emptySpouse })}>
                + Add spouse
              </Button>
            </div>
            {spouses.fields.length === 0 && (
              <p className="rounded-xl border border-dashed border-brand-200 px-5 py-10 text-center text-sm text-brand-400">
                No spouse on this application.
              </p>
            )}
            {spouses.fields.map((field, index) => (
              <FieldGroup key={field.id} title={`Spouse ${index + 1}`}>
                <FormRow label="First names" htmlFor={`spouses.${index}.firstNames`}>
                  <Input {...register(`spouses.${index}.firstNames`)} />
                </FormRow>
                <FormRow label="Surname" htmlFor={`spouses.${index}.surname`}>
                  <Input {...register(`spouses.${index}.surname`)} />
                </FormRow>
                <FormRow label="ID number" htmlFor={`spouses.${index}.idNr`}>
                  <Input {...register(`spouses.${index}.idNr`)} />
                </FormRow>
                <FormRow label="Date of birth" htmlFor={`spouses.${index}.dateOfBirth`}>
                  <Input type="date" {...register(`spouses.${index}.dateOfBirth`)} />
                </FormRow>
                <FormRow label="Age" htmlFor={`spouses.${index}.age`}>
                  <Input type="number" {...register(`spouses.${index}.age`)} />
                </FormRow>
                <FormRow label="Relationship" htmlFor={`spouses.${index}.relationship`}>
                  <Input {...register(`spouses.${index}.relationship`)} />
                </FormRow>
                <FormRow label="Cell" htmlFor={`spouses.${index}.cell`}>
                  <Input {...register(`spouses.${index}.cell`)} />
                </FormRow>
                <FormRow label="Email" htmlFor={`spouses.${index}.email`}>
                  <Input {...register(`spouses.${index}.email`)} />
                </FormRow>
                <FormRow label="Address" htmlFor={`spouses.${index}.address`} className="md:col-span-2">
                  <Input {...register(`spouses.${index}.address`)} />
                </FormRow>
                <FormRow label="City" htmlFor={`spouses.${index}.city`}>
                  <Input {...register(`spouses.${index}.city`)} />
                </FormRow>
                <FormRow label="Postal code" htmlFor={`spouses.${index}.postalCode`}>
                  <Input {...register(`spouses.${index}.postalCode`)} />
                </FormRow>
                <div className="md:col-span-2">
                  <Button type="button" variant="ghost" className="text-accent-600" onClick={() => spouses.remove(index)}>
                    Remove spouse
                  </Button>
                </div>
              </FieldGroup>
            ))}
          </div>
        )}

        {tab === "dependants" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <p className="text-sm text-brand-500">
                Children leave the policy at 21. A warning appears from 3 months before that birthday.
              </p>
              <Button type="button" variant="outline" onClick={() => dependants.append({ ...emptyDependant })}>
                + Add dependant
              </Button>
            </div>
            {dependants.fields.length === 0 && (
              <p className="rounded-xl border border-dashed border-brand-200 px-5 py-10 text-center text-sm text-brand-400">
                No dependants on this application.
              </p>
            )}
            {dependants.fields.map((field, index) => {
              const alert = dependantAlerts[index];
              return (
                <div key={field.id} className="space-y-2">
                  {alert && (
                    <RuleBanner tone={alert.level === "off" ? "error" : "warn"}>{alert.message}</RuleBanner>
                  )}
                  <FieldGroup title={`Dependant ${index + 1}`}>
                    <FormRow label="First name" htmlFor={`dependants.${index}.firstName`}>
                      <Input {...register(`dependants.${index}.firstName`)} />
                    </FormRow>
                    <FormRow label="Surname" htmlFor={`dependants.${index}.surname`}>
                      <Input {...register(`dependants.${index}.surname`)} />
                    </FormRow>
                    <FormRow label="ID number" htmlFor={`dependants.${index}.idNr`}>
                      <Input {...register(`dependants.${index}.idNr`)} />
                    </FormRow>
                    <FormRow label="Date of birth" htmlFor={`dependants.${index}.dateOfBirth`}>
                      <Input type="date" {...register(`dependants.${index}.dateOfBirth`)} />
                    </FormRow>
                    <FormRow label="Age" htmlFor={`dependants.${index}.age`} error={errors.dependants?.[index]?.age?.message}>
                      <Input type="number" {...register(`dependants.${index}.age`)} />
                    </FormRow>
                    <FormRow label="Status" htmlFor={`dependants.${index}.status`}>
                      <Input {...register(`dependants.${index}.status`)} />
                    </FormRow>
                    <FormRow label="Student" htmlFor={`dependants.${index}.student`}>
                      <label className="flex items-center gap-2 pt-2 text-sm text-brand-700">
                        <input type="checkbox" {...register(`dependants.${index}.student`)} />
                        Yes
                      </label>
                    </FormRow>
                    <FormRow label="Notes" htmlFor={`dependants.${index}.notes`} className="md:col-span-2">
                      <Input {...register(`dependants.${index}.notes`)} />
                    </FormRow>
                    <div className="md:col-span-2">
                      <Button type="button" variant="ghost" className="text-accent-600" onClick={() => dependants.remove(index)}>
                        Remove dependant
                      </Button>
                    </div>
                  </FieldGroup>
                </div>
              );
            })}
          </div>
        )}

        {tab === "beneficiaries" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-brand-500">Beneficiaries linked to this membership.</p>
              <Button type="button" variant="outline" onClick={() => beneficiaries.append({ ...emptyBeneficiary })}>
                + Add beneficiary
              </Button>
            </div>
            {beneficiaries.fields.length === 0 && (
              <p className="rounded-xl border border-dashed border-brand-200 px-5 py-10 text-center text-sm text-brand-400">
                No beneficiaries on this application.
              </p>
            )}
            {beneficiaries.fields.map((field, index) => (
              <FieldGroup key={field.id} title={`Beneficiary ${index + 1}`}>
                <FormRow label="First names" htmlFor={`beneficiaries.${index}.firstNames`}>
                  <Input {...register(`beneficiaries.${index}.firstNames`)} />
                </FormRow>
                <FormRow label="Surname" htmlFor={`beneficiaries.${index}.surname`}>
                  <Input {...register(`beneficiaries.${index}.surname`)} />
                </FormRow>
                <FormRow label="ID number" htmlFor={`beneficiaries.${index}.idNr`}>
                  <Input {...register(`beneficiaries.${index}.idNr`)} />
                </FormRow>
                <FormRow label="Date of birth" htmlFor={`beneficiaries.${index}.dateOfBirth`}>
                  <Input type="date" {...register(`beneficiaries.${index}.dateOfBirth`)} />
                </FormRow>
                <FormRow label="Age" htmlFor={`beneficiaries.${index}.age`}>
                  <Input type="number" {...register(`beneficiaries.${index}.age`)} />
                </FormRow>
                <FormRow label="Occupation" htmlFor={`beneficiaries.${index}.occupation`}>
                  <Input {...register(`beneficiaries.${index}.occupation`)} />
                </FormRow>
                <FormRow label="Cell" htmlFor={`beneficiaries.${index}.cellNr`}>
                  <Input {...register(`beneficiaries.${index}.cellNr`)} />
                </FormRow>
                <FormRow label="Email" htmlFor={`beneficiaries.${index}.email`}>
                  <Input {...register(`beneficiaries.${index}.email`)} />
                </FormRow>
                <FormRow label="Address" htmlFor={`beneficiaries.${index}.address`} className="md:col-span-2">
                  <Input {...register(`beneficiaries.${index}.address`)} />
                </FormRow>
                <FormRow label="City" htmlFor={`beneficiaries.${index}.city`}>
                  <Input {...register(`beneficiaries.${index}.city`)} />
                </FormRow>
                <FormRow label="Postal code" htmlFor={`beneficiaries.${index}.postalCode`}>
                  <Input {...register(`beneficiaries.${index}.postalCode`)} />
                </FormRow>
                <div className="md:col-span-2">
                  <Button type="button" variant="ghost" className="text-accent-600" onClick={() => beneficiaries.remove(index)}>
                    Remove beneficiary
                  </Button>
                </div>
              </FieldGroup>
            ))}
          </div>
        )}

        {tab === "policy" && (
          <div className="space-y-4">
            <RuleBanner tone="info">{waitingNote}</RuleBanner>
            <RuleBanner tone="info">
              Members stay in the category they join. Age bands are used only when choosing the
              join category — fees later use that same category.
            </RuleBanner>
            <FieldGroup title="Policy details">
              <FormRow label="Agent" htmlFor="agentId">
                <Select id="agentId" {...register("agentId")}>
                  <option value="">Select agent…</option>
                  {agents.map((a) => (
                    <option key={a.accessId} value={a.accessId}>
                      {a.label}
                    </option>
                  ))}
                </Select>
              </FormRow>
              <FormRow label="Branch" htmlFor="branch">
                <Select id="branch" {...register("branch")}>
                  <option value="">—</option>
                  {branches.map((b) => (
                    <option key={b.accessId} value={String(b.accessId)}>
                      {b.name}
                    </option>
                  ))}
                </Select>
              </FormRow>
              <FormRow label="SVF policy #" htmlFor="svfPolNr">
                <Input id="svfPolNr" {...register("svfPolNr")} />
              </FormRow>
              <FormRow label="Agent policy #" htmlFor="agentPolNr">
                <Input id="agentPolNr" {...register("agentPolNr")} />
              </FormRow>
              <FormRow label="Scheme code" htmlFor="schemeCode">
                <Input id="schemeCode" {...register("schemeCode")} />
              </FormRow>
              <FormRow
                label="Join category"
                htmlFor="category"
                error={errors.category?.message}
              >
                {lockedCategory ? (
                  <>
                    <input type="hidden" {...register("category")} />
                    <Input id="category" value={categoryLabel} readOnly disabled />
                    <p className="mt-1 text-xs text-brand-400">
                      Locked at join — not changed when the member ages.
                    </p>
                  </>
                ) : (
                  <Select id="category" {...register("category")}>
                    <option value="">Select category…</option>
                    {categories.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.name}
                        {c.ageGroup ? ` · ${c.ageGroup}` : ""}
                        {c.catCode ? ` (${c.catCode})` : ""}
                      </option>
                    ))}
                  </Select>
                )}
              </FormRow>
              <FormRow label="Entry date" htmlFor="entryDate">
                <Input id="entryDate" type="date" {...register("entryDate")} />
              </FormRow>
              <FormRow label="Cover start (after waiting period)" htmlFor="coverStart">
                <Input id="coverStart" type="date" {...register("coverStart")} />
              </FormRow>
              <FormRow label="Status" htmlFor="status">
                <Select id="status" {...register("status")}>
                  <option value="Temporary">Temporary</option>
                  <option value="1">Active (1)</option>
                  <option value="Approved">Approved</option>
                  <option value="3">Inactive (3)</option>
                </Select>
              </FormRow>
            </FieldGroup>
          </div>
        )}
      </div>
    </form>
  );
}
