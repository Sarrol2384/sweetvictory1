"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { addFeesSchema, receiptSchema } from "@/lib/schema";
import { requirePermission } from "@/lib/auth/session";

export type ActionResult = { ok: boolean; error?: string; id?: number; count?: number };

function parseDate(v?: string): Date | null {
  if (!v) return null;
  const d = new Date(v);
  return isNaN(d.getTime()) ? null : d;
}

async function nextPaymentAccessId(): Promise<number> {
  const top = await prisma.payment.aggregate({ _max: { accessId: true } });
  return (top._max.accessId ?? 0) + 1;
}

async function nextReceiptNr(): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = String(year);
  const latest = await prisma.payment.findFirst({
    where: { receiptNr: { startsWith: prefix } },
    orderBy: { receiptNr: "desc" },
    select: { receiptNr: true },
  });
  let seq = 1;
  if (latest?.receiptNr) {
    const tail = latest.receiptNr.slice(prefix.length);
    const n = parseInt(tail, 10);
    if (Number.isFinite(n)) seq = n + 1;
  }
  return `${prefix}${String(seq).padStart(4, "0")}`;
}

export async function createReceipt(raw: Record<string, unknown>): Promise<ActionResult> {
  const auth = await requirePermission("write");
  if (!auth.ok) return { ok: false, error: auth.error };
  const parsed = receiptSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid data" };
  }
  const v = parsed.data;

  const holder = await prisma.policyHolder.findUnique({ where: { id: v.policyHolderId } });
  if (!holder) return { ok: false, error: "Member not found" };

  const accessId = await nextPaymentAccessId();
  const receiptNr = v.receiptNr?.trim() || (await nextReceiptNr());

  const created = await prisma.payment.create({
    data: {
      accessId,
      accessPolId: holder.accessId,
      policyHolderId: holder.id,
      amount: v.amount,
      discount: v.discount ?? 0,
      paymentDate: parseDate(v.paymentDate) ?? new Date(),
      receiptNr,
      paymentMethodId: v.paymentMethodId ?? null,
      premieId: v.premieId ?? null,
      agentId: holder.agentId ?? null,
      policyNo: v.policyNo ?? holder.svfPolNr ?? holder.agentPolNr ?? null,
      notes: v.notes ?? null,
      feeYear: v.feeYear ?? null,
      feeMonth: v.feeMonth ?? null,
    },
  });

  // Mark prem paid on agent link when a positive receipt is recorded
  if (v.amount > 0) {
    await prisma.policyAgentLink.updateMany({
      where: { policyHolderId: holder.id },
      data: { premPaid: true },
    });
  }

  revalidatePath("/policies");
  revalidatePath(`/policies/${holder.id}`);
  revalidatePath(`/policies/${holder.id}/payments`);
  revalidatePath("/policies/receipts");
  return { ok: true, id: created.id };
}

export async function updateReceipt(
  id: number,
  raw: Record<string, unknown>,
): Promise<ActionResult> {
  const auth = await requirePermission("write");
  if (!auth.ok) return { ok: false, error: auth.error };
  const parsed = receiptSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid data" };
  }
  const v = parsed.data;

  const existing = await prisma.payment.findUnique({ where: { id } });
  if (!existing) return { ok: false, error: "Receipt not found" };

  const holder = await prisma.policyHolder.findUnique({ where: { id: v.policyHolderId } });
  if (!holder) return { ok: false, error: "Member not found" };

  await prisma.payment.update({
    where: { id },
    data: {
      accessPolId: holder.accessId,
      policyHolderId: holder.id,
      amount: v.amount,
      discount: v.discount ?? 0,
      paymentDate: parseDate(v.paymentDate) ?? existing.paymentDate,
      receiptNr: v.receiptNr ?? existing.receiptNr,
      paymentMethodId: v.paymentMethodId ?? null,
      premieId: v.premieId ?? null,
      agentId: holder.agentId ?? null,
      policyNo: v.policyNo ?? holder.svfPolNr ?? holder.agentPolNr ?? null,
      notes: v.notes ?? null,
      feeYear: v.feeYear ?? null,
      feeMonth: v.feeMonth ?? null,
    },
  });

  revalidatePath("/policies");
  revalidatePath(`/policies/${holder.id}`);
  revalidatePath(`/policies/${holder.id}/payments`);
  revalidatePath("/policies/receipts");
  return { ok: true, id };
}

export async function addPolicyFees(raw: Record<string, unknown>): Promise<ActionResult> {
  const auth = await requirePermission("write");
  if (!auth.ok) return { ok: false, error: auth.error };
  const parsed = addFeesSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid data" };
  }
  const v = parsed.data;

  const holder = await prisma.policyHolder.findUnique({ where: { id: v.policyHolderId } });
  if (!holder) return { ok: false, error: "Member not found" };

  const premie = await prisma.premie.findFirst({ where: { accessId: v.premieId } });
  if (!premie) return { ok: false, error: "Premie / fee not found" };

  // Enforce join-category lock: fees must match the member's stored category
  if (holder.category && premie.memberCategory && premie.memberCategory !== holder.category) {
    return {
      ok: false,
      error: `Premie is for category ${premie.memberCategory}, but this member joined in category ${holder.category}.`,
    };
  }

  const months = [...new Set(v.months)].sort((a, b) => a - b);
  const paymentDate = parseDate(v.paymentDate) ?? new Date();
  const receiptNr = v.receiptNr?.trim() || (await nextReceiptNr());
  let accessId = await nextPaymentAccessId();
  const policyNo = holder.svfPolNr ?? holder.agentPolNr ?? null;

  const created = await prisma.$transaction(
    months.map((month, i) =>
      prisma.payment.create({
        data: {
          accessId: accessId + i,
          accessPolId: holder.accessId,
          policyHolderId: holder.id,
          amount: v.amount,
          discount: 0,
          paymentDate,
          receiptNr: months.length === 1 ? receiptNr : `${receiptNr}-${String(month).padStart(2, "0")}`,
          paymentMethodId: v.paymentMethodId ?? null,
          premieId: v.premieId,
          agentId: holder.agentId ?? null,
          policyNo,
          notes: v.notes ?? `Fee ${premie.premieCode ?? premie.accessId} · ${v.year}-${String(month).padStart(2, "0")}`,
          feeYear: v.year,
          feeMonth: month,
        },
      }),
    ),
  );

  if (v.amount > 0) {
    await prisma.policyAgentLink.updateMany({
      where: { policyHolderId: holder.id },
      data: { premPaid: true },
    });
  }

  revalidatePath("/policies");
  revalidatePath(`/policies/${holder.id}`);
  revalidatePath(`/policies/${holder.id}/payments`);
  revalidatePath("/policies/receipts");
  return { ok: true, id: created[0]?.id, count: created.length };
}
