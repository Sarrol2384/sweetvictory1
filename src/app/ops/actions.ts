"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import type { ActionResult } from "@/app/actions";
import { requirePermission } from "@/lib/auth/session";

function parseDate(v?: string): Date | null {
  if (!v) return null;
  const d = new Date(v);
  return isNaN(d.getTime()) ? null : d;
}

export async function togglePaid(deceasedId: number, paid: boolean): Promise<ActionResult> {
  const auth = await requirePermission("write");
  if (!auth.ok) return { ok: false, error: auth.error };
  await prisma.deceased.update({ where: { id: deceasedId }, data: { paid } });
  revalidatePath("/paid");
  revalidatePath("/deceased");
  revalidatePath(`/deceased/${deceasedId}`);
  return { ok: true, id: deceasedId };
}

export async function createMovement(raw: Record<string, unknown>): Promise<ActionResult> {
  const auth = await requirePermission("write");
  if (!auth.ok) return { ok: false, error: auth.error };
  const deceasedId = Number(raw.deceasedId);
  if (!deceasedId) return { ok: false, error: "Deceased is required" };

  const row = await prisma.bodyMovement.create({
    data: {
      deceasedId,
      movedAt: parseDate(String(raw.movedAt ?? "")) ?? new Date(),
      fromLocation: String(raw.fromLocation ?? "").trim() || null,
      toLocation: String(raw.toLocation ?? "").trim() || null,
      reason: String(raw.reason ?? "").trim() || null,
      handledBy: String(raw.handledBy ?? "").trim() || null,
      notes: String(raw.notes ?? "").trim() || null,
    },
  });

  revalidatePath("/movements");
  revalidatePath(`/deceased/${deceasedId}`);
  return { ok: true, id: row.id };
}

export async function startTransfer(raw: Record<string, unknown>): Promise<ActionResult> {
  const auth = await requirePermission("write");
  if (!auth.ok) return { ok: false, error: auth.error };
  const deceasedId = Number(raw.deceasedId);
  if (!deceasedId) return { ok: false, error: "Deceased is required" };

  const row = await prisma.transfer.create({
    data: {
      deceasedId,
      transferType: String(raw.transferType ?? "INTERNAL"),
      status: "STARTED",
      fromUndertaker: String(raw.fromUndertaker ?? "").trim() || null,
      toUndertaker: String(raw.toUndertaker ?? "").trim() || null,
      handledBy: String(raw.handledBy ?? "").trim() || null,
      notes: String(raw.notes ?? "").trim() || null,
    },
  });

  revalidatePath("/transfers");
  revalidatePath(`/deceased/${deceasedId}`);
  return { ok: true, id: row.id };
}

export async function finalizeTransfer(transferId: number): Promise<ActionResult> {
  const auth = await requirePermission("write");
  if (!auth.ok) return { ok: false, error: auth.error };
  await prisma.transfer.update({
    where: { id: transferId },
    data: { status: "FINALIZED", finalizedAt: new Date() },
  });
  revalidatePath("/transfers");
  return { ok: true, id: transferId };
}

export async function bookOutExternalTransfer(transferId: number): Promise<ActionResult> {
  const auth = await requirePermission("write");
  if (!auth.ok) return { ok: false, error: auth.error };
  const t = await prisma.transfer.update({
    where: { id: transferId },
    data: { status: "BOOKED_OUT", bookedOutAt: new Date(), finalizedAt: new Date() },
    include: { deceased: true },
  });

  await prisma.deceased.update({
    where: { id: t.deceasedId },
    data: { status: "BOOKED_OUT" },
  });

  revalidatePath("/transfers");
  revalidatePath("/deceased");
  revalidatePath("/book-out");
  return { ok: true, id: transferId };
}
