"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import type { ActionResult } from "@/app/actions";
import { requirePermission } from "@/lib/auth/session";

export type LookupKind = "agent" | "undertaker" | "client" | "collectPlace";

const paths: Record<LookupKind, string> = {
  agent: "/settings/agents",
  undertaker: "/settings/undertakers",
  client: "/settings/clients",
  collectPlace: "/settings/collect-places",
};

export async function createLookup(
  kind: LookupKind,
  name: string,
): Promise<ActionResult> {
  const auth = await requirePermission("manageSettings");
  if (!auth.ok) return { ok: false, error: auth.error };
  const trimmed = name.trim();
  if (!trimmed) return { ok: false, error: "Name is required" };
  try {
    let row: { id: number };
    switch (kind) {
      case "agent":
        row = await prisma.agent.create({ data: { name: trimmed } });
        break;
      case "undertaker":
        row = await prisma.undertaker.create({ data: { name: trimmed } });
        break;
      case "client":
        row = await prisma.client.create({ data: { name: trimmed } });
        break;
      case "collectPlace":
        row = await prisma.collectPlace.create({ data: { name: trimmed } });
        break;
    }
    revalidatePath(paths[kind]);
    revalidatePath("/deceased");
    return { ok: true, id: row.id };
  } catch {
    return { ok: false, error: "Name already exists" };
  }
}

export async function updateLookup(
  kind: LookupKind,
  id: number,
  name: string,
): Promise<ActionResult> {
  const auth = await requirePermission("manageSettings");
  if (!auth.ok) return { ok: false, error: auth.error };
  const trimmed = name.trim();
  if (!trimmed) return { ok: false, error: "Name is required" };
  try {
    switch (kind) {
      case "agent":
        await prisma.agent.update({ where: { id }, data: { name: trimmed } });
        break;
      case "undertaker":
        await prisma.undertaker.update({ where: { id }, data: { name: trimmed } });
        break;
      case "client":
        await prisma.client.update({ where: { id }, data: { name: trimmed } });
        break;
      case "collectPlace":
        await prisma.collectPlace.update({ where: { id }, data: { name: trimmed } });
        break;
    }
    revalidatePath(paths[kind]);
    return { ok: true, id };
  } catch {
    return { ok: false, error: "Could not update — name may already exist" };
  }
}

export async function deleteLookup(kind: LookupKind, id: number): Promise<ActionResult> {
  const auth = await requirePermission("manageSettings");
  if (!auth.ok) return { ok: false, error: auth.error };
  try {
    switch (kind) {
      case "agent":
        await prisma.agent.delete({ where: { id } });
        break;
      case "undertaker":
        await prisma.undertaker.delete({ where: { id } });
        break;
      case "client":
        await prisma.client.delete({ where: { id } });
        break;
      case "collectPlace":
        await prisma.collectPlace.delete({ where: { id } });
        break;
    }
    revalidatePath(paths[kind]);
    return { ok: true, id };
  } catch {
    return { ok: false, error: "Could not delete" };
  }
}
