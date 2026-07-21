"use server";

import { revalidatePath } from "next/cache";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  policyApplicationSchema,
  type PolicyApplicationData,
} from "@/lib/schema";
import { requirePermission } from "@/lib/auth/session";

export type ActionResult = { ok: boolean; error?: string; id?: number };

function parseDate(v?: string): Date | null {
  if (!v) return null;
  const d = new Date(v);
  return isNaN(d.getTime()) ? null : d;
}

async function nextPolicyAccessId(): Promise<number> {
  const top = await prisma.policyHolder.aggregate({ _max: { accessId: true } });
  return (top._max.accessId ?? 0) + 1;
}

async function nextAgentLinkAccessId(): Promise<number> {
  const top = await prisma.policyAgentLink.aggregate({ _max: { accessId: true } });
  return (top._max.accessId ?? 0) + 1;
}

async function nextDependantAccessId(
  client: Prisma.TransactionClient | typeof prisma = prisma,
): Promise<number> {
  const top = await client.policyDependant.aggregate({ _max: { accessId: true } });
  return (top._max.accessId ?? 0) + 1;
}

function holderFields(v: PolicyApplicationData) {
  return {
    firstNames: v.firstNames,
    surname: v.surname,
    idNr: v.idNr ?? null,
    dateOfBirth: parseDate(v.dateOfBirth),
    age: v.age ?? null,
    nationality: v.nationality ?? null,
    birthCountry: v.birthCountry ?? null,
    resideCountry: v.resideCountry ?? null,
    category: v.category ?? null,
    occupation: v.occupation ?? null,
    email: v.email ?? null,
    fundSource: v.fundSource ?? null,
    address: v.address ?? null,
    city: v.city ?? null,
    postalCode: v.postalCode ?? null,
    province: v.province ?? null,
    homeTel: v.homeTel ?? null,
    workTel: v.workTel ?? null,
    cellNr: v.cellNr ?? null,
    status: v.status ?? null,
    entryDate: parseDate(v.entryDate),
    coverStart: parseDate(v.coverStart),
    agentPolNr: v.agentPolNr ?? null,
    schemeCode: v.schemeCode ?? null,
    notes: v.notes ?? null,
    svfPolNr: v.svfPolNr ?? null,
    branch: v.branch ?? null,
    agentId: v.agentId ?? null,
    hasSpouse: (v.spouses?.length ?? 0) > 0,
    hasDepend: (v.dependants?.length ?? 0) > 0,
  };
}

function spouseCreates(accessPolId: number, spouses: PolicyApplicationData["spouses"]) {
  return (spouses ?? [])
    .filter((s) => s.firstNames || s.surname || s.idNr)
    .map((s) => ({
      accessPolId,
      firstNames: s.firstNames ?? null,
      surname: s.surname ?? null,
      idNr: s.idNr ?? null,
      dateOfBirth: parseDate(s.dateOfBirth),
      relationship: s.relationship ?? null,
      address: s.address ?? null,
      city: s.city ?? null,
      postalCode: s.postalCode ?? null,
      province: s.province ?? null,
      homeTel: s.homeTel ?? null,
      workTel: s.workTel ?? null,
      cell: s.cell ?? null,
      email: s.email ?? null,
      age: s.age ?? null,
      status: s.status ?? null,
      notes: s.notes ?? null,
    }));
}

function beneficiaryCreates(
  accessPolId: number,
  beneficiaries: PolicyApplicationData["beneficiaries"],
) {
  return (beneficiaries ?? [])
    .filter((b) => b.firstNames || b.surname || b.idNr)
    .map((b) => ({
      accessPolId,
      firstNames: b.firstNames ?? null,
      surname: b.surname ?? null,
      idNr: b.idNr ?? null,
      dateOfBirth: parseDate(b.dateOfBirth),
      address: b.address ?? null,
      city: b.city ?? null,
      postalCode: b.postalCode ?? null,
      province: b.province ?? null,
      homeTel: b.homeTel ?? null,
      cellNr: b.cellNr ?? null,
      workTel: b.workTel ?? null,
      email: b.email ?? null,
      occupation: b.occupation ?? null,
      age: b.age ?? null,
      status: b.status ?? null,
      notes: b.notes ?? null,
    }));
}

function dependantCreates(
  startAccessId: number,
  dependants: PolicyApplicationData["dependants"],
) {
  return (dependants ?? [])
    .filter((d) => d.firstName || d.surname || d.idNr)
    .map((d, i) => ({
      accessId: startAccessId + i,
      slot: i + 1,
      firstName: d.firstName ?? null,
      surname: d.surname ?? null,
      idNr: d.idNr ?? null,
      dateOfBirth: parseDate(d.dateOfBirth),
      age: d.age ?? null,
      status: d.status ?? null,
      student: d.student ?? false,
      inUse: true,
      notes: d.notes ?? null,
    }));
}

export async function createPolicyApplication(
  raw: Record<string, unknown>,
): Promise<ActionResult> {
  const auth = await requirePermission("write");
  if (!auth.ok) return { ok: false, error: auth.error };
  const parsed = policyApplicationSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid data" };
  }
  const v = parsed.data;
  const accessId = await nextPolicyAccessId();
  const linkAccessId = await nextAgentLinkAccessId();
  const depAccessId = await nextDependantAccessId();
  const status = v.status?.trim() || "Temporary";

  const created = await prisma.policyHolder.create({
    data: {
      accessId,
      ...holderFields({ ...v, status }),
      spouses: { create: spouseCreates(accessId, v.spouses) },
      beneficiaries: { create: beneficiaryCreates(accessId, v.beneficiaries) },
      dependants: { create: dependantCreates(depAccessId, v.dependants) },
      agentLinks: {
        create: {
          accessId: linkAccessId,
          accessPolId: accessId,
          agentId: v.agentId ?? null,
          deceased: false,
          premPaid: false,
          lapsed: false,
        },
      },
    },
  });

  revalidatePath("/policies");
  revalidatePath(`/policies/${created.id}`);
  return { ok: true, id: created.id };
}

export async function updatePolicyApplication(
  id: number,
  raw: Record<string, unknown>,
): Promise<ActionResult> {
  const auth = await requirePermission("write");
  if (!auth.ok) return { ok: false, error: auth.error };
  const parsed = policyApplicationSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid data" };
  }
  const v = parsed.data;

  const existing = await prisma.policyHolder.findUnique({ where: { id } });
  if (!existing) return { ok: false, error: "Member not found" };

  // Join category is fixed for life — keep the stored category on edit
  const locked = {
    ...v,
    category: existing.category ?? v.category,
  };

  const accessId = existing.accessId;

  await prisma.$transaction(async (tx) => {
    await tx.policySpouse.deleteMany({ where: { policyHolderId: id } });
    await tx.policyBeneficiary.deleteMany({ where: { policyHolderId: id } });
    await tx.policyDependant.deleteMany({ where: { policyHolderId: id } });

    const depAccessId = await nextDependantAccessId(tx);

    await tx.policyHolder.update({
      where: { id },
      data: {
        ...holderFields(locked),
        spouses: { create: spouseCreates(accessId, locked.spouses) },
        beneficiaries: { create: beneficiaryCreates(accessId, locked.beneficiaries) },
        dependants: { create: dependantCreates(depAccessId, locked.dependants) },
      },
    });

    const link = await tx.policyAgentLink.findFirst({
      where: { policyHolderId: id },
      orderBy: { id: "asc" },
    });
    if (link) {
      await tx.policyAgentLink.update({
        where: { id: link.id },
        data: { agentId: locked.agentId ?? null, accessPolId: accessId },
      });
    } else if (locked.agentId != null) {
      const top = await tx.policyAgentLink.aggregate({ _max: { accessId: true } });
      const linkAccessId = (top._max.accessId ?? 0) + 1;
      await tx.policyAgentLink.create({
        data: {
          accessId: linkAccessId,
          accessPolId: accessId,
          policyHolderId: id,
          agentId: locked.agentId,
        },
      });
    }
  });

  revalidatePath("/policies");
  revalidatePath(`/policies/${id}`);
  return { ok: true, id };
}

export async function approvePolicyApplication(id: number): Promise<ActionResult> {
  const auth = await requirePermission("write");
  if (!auth.ok) return { ok: false, error: auth.error };
  const existing = await prisma.policyHolder.findUnique({ where: { id } });
  if (!existing) return { ok: false, error: "Member not found" };

  await prisma.policyHolder.update({
    where: { id },
    data: {
      status: "1",
      statusDate: new Date(),
    },
  });

  revalidatePath("/policies");
  revalidatePath(`/policies/${id}`);
  return { ok: true, id };
}

function agentSvfPrefix(refCode: string | null | undefined, company: string | null | undefined): string {
  const ref = (refCode ?? "").trim();
  if (ref) {
    const beforeDash = ref.split("-")[0]?.trim();
    if (beforeDash) return beforeDash.toUpperCase();
  }
  const co = (company ?? "").trim();
  if (co) return `SVF${co}`.toUpperCase();
  return "SVF";
}

function nextNumericSuffix(values: string[], prefix: string): number {
  let max = 0;
  const upper = prefix.toUpperCase();
  for (const raw of values) {
    const v = raw.trim().toUpperCase();
    if (!v.startsWith(upper)) continue;
    const rest = v.slice(upper.length).replace(/^[A-Z]+/, "");
    const n = parseInt(rest.replace(/\D/g, ""), 10);
    if (Number.isFinite(n) && n > max) max = n;
  }
  return max + 1;
}

/** When an agent is selected: branch + next SVF / agent policy numbers. */
export async function suggestPolicyDefaultsForAgent(
  agentId: number,
  categoryCode?: string | null,
): Promise<{
  ok: boolean;
  error?: string;
  branch?: string;
  schemeCode?: string;
  svfPolNr?: string;
  agentPolNr?: string;
}> {
  const auth = await requirePermission("write");
  if (!auth.ok) return { ok: false, error: auth.error };
  if (!agentId) return { ok: false, error: "Agent is required" };

  const agent = await prisma.polisAgent.findUnique({ where: { accessId: agentId } });
  if (!agent) return { ok: false, error: "Agent not found" };

  const branch = agent.area?.trim() || "";
  const schemeCode = agent.company?.trim() || "";

  const agentPolRows = await prisma.policyHolder.findMany({
    where: { agentId, agentPolNr: { not: null } },
    select: { agentPolNr: true },
  });
  let maxAgentPol = 0;
  for (const row of agentPolRows) {
    const n = parseInt(String(row.agentPolNr).replace(/\D/g, ""), 10);
    if (Number.isFinite(n) && n > maxAgentPol) maxAgentPol = n;
  }
  const agentPolNr = String(maxAgentPol + 1);

  let prefix = agentSvfPrefix(agent.refCode, agent.company);
  if (categoryCode) {
    const catId = parseInt(String(categoryCode), 10);
    if (Number.isFinite(catId)) {
      const cat = await prisma.premieCategory.findFirst({
        where: { accessId: catId },
        select: { catCode: true },
      });
      if (cat?.catCode?.trim()) prefix = cat.catCode.trim().toUpperCase();
    }
  }

  const svfRows = await prisma.policyHolder.findMany({
    where: { svfPolNr: { startsWith: prefix, mode: "insensitive" } },
    select: { svfPolNr: true },
  });
  const next = nextNumericSuffix(
    svfRows.map((r) => r.svfPolNr!).filter(Boolean),
    prefix,
  );
  const svfPolNr = `${prefix}${next}`;

  return { ok: true, branch, schemeCode, svfPolNr, agentPolNr };
}
