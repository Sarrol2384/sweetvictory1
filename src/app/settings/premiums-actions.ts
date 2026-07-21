"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { premieCategorySchema, premieSchema } from "@/lib/schema";
import { requirePermission } from "@/lib/auth/session";

export type ActionResult = { ok: boolean; error?: string; id?: number };

async function nextCategoryAccessId(): Promise<number> {
  const top = await prisma.premieCategory.aggregate({ _max: { accessId: true } });
  return (top._max.accessId ?? 0) + 1;
}

async function nextPremieAccessId(): Promise<number> {
  const top = await prisma.premie.aggregate({ _max: { accessId: true } });
  return (top._max.accessId ?? 0) + 1;
}

function revalidatePremiums() {
  revalidatePath("/settings/premiums");
  revalidatePath("/policies/new");
  revalidatePath("/policies");
}

export async function createPremieCategory(
  raw: Record<string, unknown>,
): Promise<ActionResult> {
  const auth = await requirePermission("manageSettings");
  if (!auth.ok) return { ok: false, error: auth.error };
  const parsed = premieCategorySchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid data" };
  }
  const v = parsed.data;
  const accessId = await nextCategoryAccessId();
  const created = await prisma.premieCategory.create({
    data: {
      accessId,
      catCode: v.catCode ?? null,
      name: v.name,
      ageGroup: v.ageGroup ?? null,
    },
  });
  revalidatePremiums();
  return { ok: true, id: created.id };
}

export async function updatePremieCategory(
  id: number,
  raw: Record<string, unknown>,
): Promise<ActionResult> {
  const auth = await requirePermission("manageSettings");
  if (!auth.ok) return { ok: false, error: auth.error };
  const parsed = premieCategorySchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid data" };
  }
  const v = parsed.data;
  await prisma.premieCategory.update({
    where: { id },
    data: {
      catCode: v.catCode ?? null,
      name: v.name,
      ageGroup: v.ageGroup ?? null,
    },
  });
  revalidatePremiums();
  return { ok: true, id };
}

export async function deletePremieCategory(id: number): Promise<ActionResult> {
  const auth = await requirePermission("manageSettings");
  if (!auth.ok) return { ok: false, error: auth.error };
  const cat = await prisma.premieCategory.findUnique({ where: { id } });
  if (!cat) return { ok: false, error: "Category not found" };

  const linked = await prisma.premie.count({
    where: { memberCategory: String(cat.accessId) },
  });
  if (linked > 0) {
    return {
      ok: false,
      error: `Cannot delete — ${linked} premie code(s) still use this category.`,
    };
  }

  await prisma.premieCategory.delete({ where: { id } });
  revalidatePremiums();
  return { ok: true, id };
}

export async function createPremie(raw: Record<string, unknown>): Promise<ActionResult> {
  const auth = await requirePermission("manageSettings");
  if (!auth.ok) return { ok: false, error: auth.error };
  const parsed = premieSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid data" };
  }
  const v = parsed.data;
  const accessId = await nextPremieAccessId();
  const created = await prisma.premie.create({
    data: {
      accessId,
      memberCategory: v.memberCategory,
      premieCode: v.premieCode,
      description: v.description ?? null,
      coverAmt: v.coverAmt ?? null,
      premieAmt: v.premieAmt ?? null,
      riskPremie: v.riskPremie ?? null,
      ageStart: v.ageStart ?? null,
      ageEnd: v.ageEnd ?? null,
      funeralCover: v.funeralCover ?? false,
    },
  });
  revalidatePremiums();
  return { ok: true, id: created.id };
}

export async function updatePremie(
  id: number,
  raw: Record<string, unknown>,
): Promise<ActionResult> {
  const auth = await requirePermission("manageSettings");
  if (!auth.ok) return { ok: false, error: auth.error };
  const parsed = premieSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid data" };
  }
  const v = parsed.data;
  await prisma.premie.update({
    where: { id },
    data: {
      memberCategory: v.memberCategory,
      premieCode: v.premieCode,
      description: v.description ?? null,
      coverAmt: v.coverAmt ?? null,
      premieAmt: v.premieAmt ?? null,
      riskPremie: v.riskPremie ?? null,
      ageStart: v.ageStart ?? null,
      ageEnd: v.ageEnd ?? null,
      funeralCover: v.funeralCover ?? false,
    },
  });
  revalidatePremiums();
  return { ok: true, id };
}

export async function deletePremie(id: number): Promise<ActionResult> {
  const auth = await requirePermission("manageSettings");
  if (!auth.ok) return { ok: false, error: auth.error };
  const premie = await prisma.premie.findUnique({ where: { id } });
  if (!premie) return { ok: false, error: "Premie not found" };

  const used = await prisma.payment.count({ where: { premieId: premie.accessId } });
  if (used > 0) {
    return {
      ok: false,
      error: `Cannot delete — used on ${used} payment/fee record(s).`,
    };
  }

  await prisma.premie.delete({ where: { id } });
  revalidatePremiums();
  return { ok: true, id };
}
