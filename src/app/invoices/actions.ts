"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { invoiceSchema } from "@/lib/schema";
import { requirePermission } from "@/lib/auth/session";

export type ActionResult = { ok: boolean; error?: string; id?: number };

function parseDate(v?: string): Date | null {
  if (!v) return null;
  const d = new Date(v);
  return isNaN(d.getTime()) ? null : d;
}

async function nextInvoiceAccessId(): Promise<number> {
  const top = await prisma.invoice.aggregate({ _max: { accessId: true } });
  return (top._max.accessId ?? 0) + 1;
}

async function nextInvoiceLineAccessId(): Promise<number> {
  const top = await prisma.invoiceLine.aggregate({ _max: { accessId: true } });
  return (top._max.accessId ?? 0) + 1;
}

export async function createInvoice(raw: Record<string, unknown>): Promise<ActionResult> {
  const auth = await requirePermission("write");
  if (!auth.ok) return { ok: false, error: auth.error };
  const parsed = invoiceSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid data" };
  }
  const v = parsed.data;

  const deceased = await prisma.deceased.findUnique({
    where: { id: v.deceasedId },
    select: { id: true, tagNo: true },
  });
  if (!deceased) return { ok: false, error: "Deceased record not found" };

  const accessId = await nextInvoiceAccessId();
  const lineAccessStart = await nextInvoiceLineAccessId();

  const created = await prisma.invoice.create({
    data: {
      accessId,
      tagNo: deceased.tagNo,
      deceasedId: deceased.id,
      invoiceDate: parseDate(v.invoiceDate) ?? new Date(),
      dueDate: parseDate(v.dueDate),
      customerId: v.customerId ?? null,
      removalBy: v.removalBy ?? null,
      notes: v.notes ?? null,
      lines: {
        create: v.lines.map((line, i) => ({
          accessId: lineAccessStart + i,
          itemId: line.itemId ?? null,
          quantity: line.quantity,
          unitPrice: line.unitPrice,
          discount: line.discount ?? 0,
          tax: line.tax ?? 0,
          notes: line.notes ?? null,
        })),
      },
    },
  });

  revalidatePath("/invoices");
  revalidatePath(`/invoices/${created.id}`);
  revalidatePath(`/deceased/${deceased.id}`);
  return { ok: true, id: created.id };
}
