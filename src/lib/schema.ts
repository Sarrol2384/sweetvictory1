import { z } from "zod";
import {
  dependantAgeAlert,
  eldestMemberViolation,
  resolveAge,
} from "@/lib/utils";

const optionalString = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v === "" ? undefined : v));

export const deceasedSchema = z.object({
  fullNames: z.string().trim().min(2, "Full name is required"),
  idOrBirthCert: optionalString,
  gender: z.enum(["MALE", "FEMALE", "UNKNOWN"]).default("UNKNOWN"),
  dateDeceased: optionalString,
  ageAtDeath: z
    .union([z.string(), z.number()])
    .optional()
    .transform((v) => {
      if (v === "" || v === undefined || v === null) return undefined;
      const n = Number(v);
      return Number.isFinite(n) ? n : undefined;
    }),
  causeOfDeath: optionalString,
  maritalStatus: optionalString,

  collectPlace: optionalString,
  streetAddress: optionalString,
  area: optionalString,
  propertyWithBody: optionalString,
  shelfNr: optionalString,

  removalDoneBy: optionalString,
  agent: optionalString,
  responsibleUndertaker: optionalString,

  wcNr: optionalString,
  deathCertNr: optionalString,
  burialOrderNr: optionalString,
  noticeOfDeathBI: optionalString,
  abridgedDeathCert: z.coerce.boolean().default(false),
  cremationOnly: z.coerce.boolean().default(false),

  bookedInBy: optionalString,
  bookedInDate: optionalString,
  funeralDate: optionalString,

  notes: optionalString,

  nokName: optionalString,
  nokIdNr: optionalString,
  nokAddress: optionalString,
  nokContactTel: optionalString,
  nokRelation: optionalString,
});

export type DeceasedFormValues = z.input<typeof deceasedSchema>;

export const bookOutSchema = z.object({
  deceasedId: z.coerce.number().int().positive(),
  companyUndertaker: optionalString,
  bookedInOn: optionalString,
  bookedOutOn: optionalString,
  companyRep: optionalString,
  contactNr: optionalString,
  vehicleRegNr: optionalString,
  dispatched: z.coerce.boolean().default(false),
  bookOutForCremation: z.coerce.boolean().default(false),
  bookedOutBy: optionalString,
  notes: optionalString,
});

export type BookOutFormValues = z.input<typeof bookOutSchema>;

const optionalNumber = z
  .union([z.string(), z.number()])
  .optional()
  .transform((v) => {
    if (v === "" || v === undefined || v === null) return undefined;
    const n = Number(v);
    return Number.isFinite(n) ? n : undefined;
  });

const optionalBool = z
  .union([z.boolean(), z.literal("true"), z.literal("false"), z.literal("on"), z.literal("")])
  .optional()
  .transform((v) => v === true || v === "true" || v === "on");

export const policySpouseSchema = z.object({
  firstNames: optionalString,
  surname: optionalString,
  idNr: optionalString,
  dateOfBirth: optionalString,
  relationship: optionalString,
  address: optionalString,
  city: optionalString,
  postalCode: optionalString,
  province: optionalString,
  homeTel: optionalString,
  workTel: optionalString,
  cell: optionalString,
  email: optionalString,
  age: optionalNumber,
  status: optionalString,
  notes: optionalString,
});

export const policyDependantSchema = z.object({
  firstName: optionalString,
  surname: optionalString,
  idNr: optionalString,
  dateOfBirth: optionalString,
  age: optionalNumber,
  status: optionalString,
  student: optionalBool,
  notes: optionalString,
});

export const policyBeneficiarySchema = z.object({
  firstNames: optionalString,
  surname: optionalString,
  idNr: optionalString,
  dateOfBirth: optionalString,
  address: optionalString,
  city: optionalString,
  postalCode: optionalString,
  province: optionalString,
  homeTel: optionalString,
  cellNr: optionalString,
  workTel: optionalString,
  email: optionalString,
  occupation: optionalString,
  age: optionalNumber,
  status: optionalString,
  notes: optionalString,
});

const policyApplicationBaseSchema = z.object({
  firstNames: z.string().trim().min(1, "First names are required"),
  surname: z.string().trim().min(1, "Surname is required"),
  idNr: z.string().trim().min(1, "ID number is required"),
  dateOfBirth: z.string().trim().min(1, "Date of birth is required"),
  age: z.preprocess(
    (v) => {
      if (v === "" || v === null || v === undefined) return undefined;
      const n = typeof v === "number" ? v : Number(v);
      return Number.isFinite(n) ? n : undefined;
    },
    z.number({ required_error: "Age is required" }).int().nonnegative("Age is required"),
  ),
  nationality: z.string().trim().min(1, "Nationality is required"),
  birthCountry: z.string().trim().min(1, "Country of birth is required"),
  resideCountry: z.string().trim().min(1, "Country of residence is required"),
  category: optionalString,
  occupation: z.string().trim().min(1, "Occupation is required"),
  email: optionalString,
  fundSource: z.string().trim().min(1, "Source of funds is required"),
  address: optionalString,
  city: optionalString,
  postalCode: optionalString,
  province: optionalString,
  homeTel: optionalString,
  workTel: optionalString,
  cellNr: z
    .string()
    .trim()
    .min(1, "A contact number is required (cell, or another number where they can be reached)"),
  status: optionalString,
  entryDate: optionalString,
  coverStart: optionalString,
  agentPolNr: optionalString,
  schemeCode: optionalString,
  notes: optionalString,
  svfPolNr: optionalString,
  branch: optionalString,
  agentId: optionalNumber,
  spouses: z.array(policySpouseSchema).default([]),
  dependants: z.array(policyDependantSchema).default([]),
  beneficiaries: z.array(policyBeneficiarySchema).default([]),
});

export const policyApplicationSchema = policyApplicationBaseSchema.superRefine((data, ctx) => {
  const mainAge = resolveAge({
    dateOfBirth: data.dateOfBirth,
    idNr: data.idNr,
    age: data.age,
  });
  const people = [
    {
      role: "main",
      name: [data.firstNames, data.surname].filter(Boolean).join(" "),
      age: mainAge,
    },
    ...(data.spouses ?? []).map((s) => ({
      role: "spouse",
      name: [s.firstNames, s.surname].filter(Boolean).join(" ") || "Spouse",
      age: resolveAge({ dateOfBirth: s.dateOfBirth, idNr: s.idNr, age: s.age }),
    })),
    ...(data.dependants ?? []).map((d) => ({
      role: "dependant",
      name: [d.firstName, d.surname].filter(Boolean).join(" ") || "Dependant",
      age: resolveAge({ dateOfBirth: d.dateOfBirth, idNr: d.idNr, age: d.age }),
    })),
  ];

  const eldestErr = eldestMemberViolation(people);
  if (eldestErr) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: eldestErr, path: ["dateOfBirth"] });
  }

  (data.dependants ?? []).forEach((d, i) => {
    const alert = dependantAgeAlert({
      dateOfBirth: d.dateOfBirth,
      idNr: d.idNr,
      age: d.age,
      name: [d.firstName, d.surname].filter(Boolean).join(" "),
    });
    if (alert?.level === "off") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: alert.message,
        path: ["dependants", i, "age"],
      });
    }
  });
});

export type PolicyApplicationFormValues = z.input<typeof policyApplicationBaseSchema>;
export type PolicyApplicationData = z.output<typeof policyApplicationSchema>;

/** Access used numeric codes; web apps also use Temporary / Approved labels. */
export function policyStatusLabel(status: string | null | undefined): string {
  if (!status) return "—";
  if (status === "1") return "Active";
  if (status === "3") return "Inactive";
  if (status === "Temporary") return "Temporary";
  if (status === "Approved") return "Approved";
  return status;
}

export function isTemporaryPolicyStatus(status: string | null | undefined): boolean {
  return status === "Temporary";
}

export const receiptSchema = z.object({
  policyHolderId: z.coerce.number().int().positive(),
  amount: z.coerce.number().min(0, "Amount is required"),
  discount: optionalNumber,
  paymentDate: z.string().trim().min(1, "Payment date is required"),
  receiptNr: optionalString,
  paymentMethodId: optionalNumber,
  premieId: optionalNumber,
  policyNo: optionalString,
  notes: optionalString,
  feeYear: optionalNumber,
  feeMonth: optionalNumber,
});

export type ReceiptFormValues = z.input<typeof receiptSchema>;
export type ReceiptData = z.output<typeof receiptSchema>;

export const addFeesSchema = z.object({
  policyHolderId: z.coerce.number().int().positive(),
  premieId: z.coerce.number().int().positive({ message: "Select a premie / fee" }),
  amount: z.coerce.number().min(0, "Amount is required"),
  year: z.coerce.number().int().min(2000).max(2100),
  months: z.array(z.coerce.number().int().min(1).max(12)).min(1, "Select at least one month"),
  receiptNr: optionalString,
  paymentMethodId: optionalNumber,
  paymentDate: optionalString,
  notes: optionalString,
});

export type AddFeesFormValues = z.input<typeof addFeesSchema>;
export type AddFeesData = z.output<typeof addFeesSchema>;

export const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export function formatMoney(amount: number | null | undefined): string {
  if (amount == null || !Number.isFinite(amount)) return "—";
  return `R ${amount.toLocaleString("en-ZA", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export const invoiceLineSchema = z.object({
  itemId: optionalNumber,
  quantity: z.coerce.number().min(0.01, "Quantity required"),
  unitPrice: z.coerce.number().min(0, "Unit price required"),
  discount: optionalNumber,
  tax: optionalNumber,
  notes: optionalString,
});

export const invoiceSchema = z.object({
  deceasedId: z.coerce.number().int().positive("Select a deceased record"),
  invoiceDate: z.string().trim().min(1, "Invoice date is required"),
  dueDate: optionalString,
  customerId: optionalNumber,
  removalBy: optionalString,
  notes: optionalString,
  lines: z.array(invoiceLineSchema).min(1, "Add at least one line item"),
});

export type InvoiceFormValues = z.input<typeof invoiceSchema>;
export type InvoiceData = z.output<typeof invoiceSchema>;

export const premieCategorySchema = z.object({
  catCode: optionalString,
  name: z.string().trim().min(1, "Category name is required"),
  ageGroup: optionalString,
});

export type PremieCategoryFormValues = z.input<typeof premieCategorySchema>;

export const premieSchema = z.object({
  memberCategory: z.string().trim().min(1, "Category is required"),
  premieCode: z.string().trim().min(1, "Premie code is required"),
  description: optionalString,
  coverAmt: optionalNumber,
  premieAmt: optionalNumber,
  riskPremie: optionalNumber,
  ageStart: optionalNumber,
  ageEnd: optionalNumber,
  funeralCover: optionalBool,
});

export type PremieFormValues = z.input<typeof premieSchema>;
export type PremieData = z.output<typeof premieSchema>;
