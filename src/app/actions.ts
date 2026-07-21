"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { deceasedSchema, bookOutSchema } from "@/lib/schema";
import { ageFromIdAndDeath, daysBetween } from "@/lib/utils";
import { requirePermission } from "@/lib/auth/session";

function parseDate(v?: string): Date | null {
  if (!v) return null;
  const d = new Date(v);
  return isNaN(d.getTime()) ? null : d;
}

async function nextTagNo(): Promise<number> {
  const top = await prisma.deceased.findFirst({
    orderBy: { tagNo: "desc" },
    select: { tagNo: true },
  });
  return (top?.tagNo ?? 8000) + 1;
}

export type ActionResult = { ok: boolean; error?: string; id?: number };

export async function createDeceased(raw: Record<string, unknown>): Promise<ActionResult> {
  const auth = await requirePermission("write");
  if (!auth.ok) return { ok: false, error: auth.error };
  const parsed = deceasedSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid data" };
  }
  const v = parsed.data;
  const dateDeceased = parseDate(v.dateDeceased);
  const age = v.ageAtDeath ?? ageFromIdAndDeath(v.idOrBirthCert, dateDeceased) ?? undefined;
  const tagNo = await nextTagNo();

  const created = await prisma.deceased.create({
    data: {
      tagNo,
      fullNames: v.fullNames,
      idOrBirthCert: v.idOrBirthCert,
      gender: v.gender,
      dateDeceased,
      ageAtDeath: age,
      causeOfDeath: v.causeOfDeath,
      maritalStatus: v.maritalStatus,
      collectPlace: v.collectPlace,
      streetAddress: v.streetAddress,
      area: v.area,
      propertyWithBody: v.propertyWithBody,
      shelfNr: v.shelfNr,
      removalDoneBy: v.removalDoneBy,
      agent: v.agent,
      responsibleUndertaker: v.responsibleUndertaker,
      wcNr: v.wcNr,
      deathCertNr: v.deathCertNr,
      burialOrderNr: v.burialOrderNr,
      noticeOfDeathBI: v.noticeOfDeathBI,
      abridgedDeathCert: v.abridgedDeathCert,
      cremationOnly: v.cremationOnly,
      bookedInBy: v.bookedInBy,
      bookedInDate: parseDate(v.bookedInDate) ?? new Date(),
      funeralDate: parseDate(v.funeralDate),
      notes: v.notes,
      nextOfKin: v.nokName
        ? {
            create: {
              name: v.nokName,
              idNr: v.nokIdNr,
              address: v.nokAddress,
              contactTel: v.nokContactTel,
              relation: v.nokRelation,
            },
          }
        : undefined,
    },
  });

  revalidatePath("/deceased");
  revalidatePath("/");
  return { ok: true, id: created.id };
}

export async function updateDeceased(
  id: number,
  raw: Record<string, unknown>,
): Promise<ActionResult> {
  const auth = await requirePermission("write");
  if (!auth.ok) return { ok: false, error: auth.error };
  const parsed = deceasedSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid data" };
  }
  const v = parsed.data;
  const dateDeceased = parseDate(v.dateDeceased);
  const age = v.ageAtDeath ?? ageFromIdAndDeath(v.idOrBirthCert, dateDeceased) ?? undefined;

  await prisma.deceased.update({
    where: { id },
    data: {
      fullNames: v.fullNames,
      idOrBirthCert: v.idOrBirthCert,
      gender: v.gender,
      dateDeceased,
      ageAtDeath: age,
      causeOfDeath: v.causeOfDeath,
      maritalStatus: v.maritalStatus,
      collectPlace: v.collectPlace,
      streetAddress: v.streetAddress,
      area: v.area,
      propertyWithBody: v.propertyWithBody,
      shelfNr: v.shelfNr,
      removalDoneBy: v.removalDoneBy,
      agent: v.agent,
      responsibleUndertaker: v.responsibleUndertaker,
      wcNr: v.wcNr,
      deathCertNr: v.deathCertNr,
      burialOrderNr: v.burialOrderNr,
      noticeOfDeathBI: v.noticeOfDeathBI,
      abridgedDeathCert: v.abridgedDeathCert,
      cremationOnly: v.cremationOnly,
      bookedInBy: v.bookedInBy,
      bookedInDate: parseDate(v.bookedInDate),
      funeralDate: parseDate(v.funeralDate),
      notes: v.notes,
    },
  });

  // Upsert single next-of-kin (MVP supports one primary contact via the form)
  if (v.nokName) {
    const existing = await prisma.nextOfKin.findFirst({ where: { deceasedId: id } });
    if (existing) {
      await prisma.nextOfKin.update({
        where: { id: existing.id },
        data: {
          name: v.nokName,
          idNr: v.nokIdNr,
          address: v.nokAddress,
          contactTel: v.nokContactTel,
          relation: v.nokRelation,
        },
      });
    } else {
      await prisma.nextOfKin.create({
        data: {
          deceasedId: id,
          name: v.nokName,
          idNr: v.nokIdNr,
          address: v.nokAddress,
          contactTel: v.nokContactTel,
          relation: v.nokRelation,
        },
      });
    }
  }

  revalidatePath("/deceased");
  revalidatePath(`/deceased/${id}`);
  revalidatePath("/");
  return { ok: true, id };
}

export async function deleteDeceased(id: number): Promise<void> {
  const auth = await requirePermission("write");
  if (!auth.ok) redirect("/deceased");
  await prisma.deceased.delete({ where: { id } });
  revalidatePath("/deceased");
  revalidatePath("/");
  redirect("/deceased");
}

export async function bookOut(raw: Record<string, unknown>): Promise<ActionResult> {
  const auth = await requirePermission("write");
  if (!auth.ok) return { ok: false, error: auth.error };
  const parsed = bookOutSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid data" };
  }
  const v = parsed.data;
  const deceased = await prisma.deceased.findUnique({ where: { id: v.deceasedId } });
  if (!deceased) return { ok: false, error: "Deceased record not found" };

  const bookedInOn = parseDate(v.bookedInOn) ?? deceased.bookedInDate ?? new Date();
  const bookedOutOn = parseDate(v.bookedOutOn) ?? new Date();
  const days = daysBetween(bookedInOn, bookedOutOn);

  await prisma.bookOut.upsert({
    where: { deceasedId: v.deceasedId },
    create: {
      deceasedId: v.deceasedId,
      companyUndertaker: v.companyUndertaker ?? deceased.responsibleUndertaker,
      bookedInOn,
      bookedOutOn,
      daysIn: days ?? undefined,
      companyRep: v.companyRep,
      contactNr: v.contactNr,
      vehicleRegNr: v.vehicleRegNr,
      dispatched: v.dispatched,
      bookOutForCremation: v.bookOutForCremation,
      bookedOutBy: v.bookedOutBy,
      notes: v.notes,
    },
    update: {
      companyUndertaker: v.companyUndertaker ?? deceased.responsibleUndertaker,
      bookedInOn,
      bookedOutOn,
      daysIn: days ?? undefined,
      companyRep: v.companyRep,
      contactNr: v.contactNr,
      vehicleRegNr: v.vehicleRegNr,
      dispatched: v.dispatched,
      bookOutForCremation: v.bookOutForCremation,
      bookedOutBy: v.bookedOutBy,
      notes: v.notes,
    },
  });

  await prisma.deceased.update({
    where: { id: v.deceasedId },
    data: { status: "BOOKED_OUT" },
  });

  revalidatePath("/deceased");
  revalidatePath(`/deceased/${v.deceasedId}`);
  revalidatePath("/book-out");
  revalidatePath(`/book-out/${v.deceasedId}`);
  revalidatePath("/");
  revalidatePath("/reports");
  return { ok: true, id: v.deceasedId };
}

export async function undoBookOut(deceasedId: number): Promise<ActionResult> {
  const auth = await requirePermission("write");
  if (!auth.ok) return { ok: false, error: auth.error };
  await prisma.bookOut.deleteMany({ where: { deceasedId } });
  await prisma.deceased.update({
    where: { id: deceasedId },
    data: { status: "IN_FRIDGE" },
  });
  revalidatePath("/deceased");
  revalidatePath(`/deceased/${deceasedId}`);
  revalidatePath("/");
  return { ok: true, id: deceasedId };
}
