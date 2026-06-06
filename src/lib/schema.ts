import { z } from "zod";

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
