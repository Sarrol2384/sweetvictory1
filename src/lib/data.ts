import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

export async function getLookups() {
  const [undertakers, agents, clients, collectPlaces] = await Promise.all([
    prisma.undertaker.findMany({ orderBy: { name: "asc" } }),
    prisma.agent.findMany({ orderBy: { name: "asc" } }),
    prisma.client.findMany({ orderBy: { name: "asc" } }),
    prisma.collectPlace.findMany({ orderBy: { name: "asc" } }),
  ]);
  return {
    undertakers: undertakers.map((u) => u.name),
    agents: agents.map((a) => a.name),
    clients: clients.map((c) => c.name),
    collectPlaces: collectPlaces.map((c) => c.name),
  };
}

export type DeceasedFilters = {
  q?: string;
  status?: "IN_FRIDGE" | "BOOKED_OUT" | "ALL";
  undertaker?: string;
  agent?: string;
  paid?: "true" | "false" | "ALL";
};

export async function getDeceasedList(filters: DeceasedFilters = {}) {
  const where: Prisma.DeceasedWhereInput = {};

  if (filters.status && filters.status !== "ALL") {
    where.status = filters.status;
  }
  if (filters.undertaker) {
    where.responsibleUndertaker = filters.undertaker;
  }
  if (filters.agent) {
    where.agent = filters.agent;
  }
  if (filters.paid === "true") where.paid = true;
  if (filters.paid === "false") where.paid = false;
  if (filters.q) {
    where.OR = [
      { fullNames: { contains: filters.q } },
      { idOrBirthCert: { contains: filters.q } },
    ];
    const asNum = parseInt(filters.q, 10);
    if (!isNaN(asNum)) {
      where.OR.push({ tagNo: asNum });
    }
  }

  return prisma.deceased.findMany({
    where,
    include: { bookOut: true, nextOfKin: true },
    orderBy: [{ status: "asc" }, { tagNo: "desc" }],
    ...(filters.status === "ALL" && !filters.q ? { take: 500 } : {}),
  });
}

export async function getDeceased(id: number) {
  return prisma.deceased.findUnique({
    where: { id },
    include: { bookOut: true, nextOfKin: true, movements: true, transfers: true },
  });
}

export async function getMovements() {
  return prisma.bodyMovement.findMany({
    include: { deceased: true },
    orderBy: { movedAt: "desc" },
    take: 100,
  });
}

export type FridgeCheckFilters = {
  q?: string;
  from?: string;
  to?: string;
};

export async function getFridgeChecks(filters: FridgeCheckFilters = {}) {
  const where: Prisma.FridgeCheckWhereInput = {};

  if (filters.q) {
    const asNum = parseInt(filters.q, 10);
    where.OR = [
      { deceasedName: { contains: filters.q } },
      { undertaker: { contains: filters.q } },
      { doneBy: { contains: filters.q } },
      { rak: { contains: filters.q } },
    ];
    if (!isNaN(asNum)) {
      where.OR.push({ tagNo: asNum });
    }
  }

  if (filters.from || filters.to) {
    where.doneOn = {};
    if (filters.from) (where.doneOn as Prisma.DateTimeFilter).gte = new Date(filters.from);
    if (filters.to) {
      const to = new Date(filters.to);
      to.setHours(23, 59, 59, 999);
      (where.doneOn as Prisma.DateTimeFilter).lte = to;
    }
  }

  const [rows, total] = await Promise.all([
    prisma.fridgeCheck.findMany({
      where,
      include: { deceased: { select: { id: true, tagNo: true, fullNames: true, status: true } } },
      orderBy: [{ doneOn: "desc" }, { accessId: "desc" }],
      take: 200,
    }),
    prisma.fridgeCheck.count({ where }),
  ]);

  return { rows, total };
}

export async function getTransfers() {
  return prisma.transfer.findMany({
    include: { deceased: true },
    orderBy: { startedAt: "desc" },
    take: 100,
  });
}

export async function getFuneralList(filters: ReportFilters = {}) {
  const where: Prisma.DeceasedWhereInput = {
    NOT: { funeralDate: null },
  };
  if (filters.from || filters.to) {
    where.funeralDate = {};
    if (filters.from) (where.funeralDate as Prisma.DateTimeFilter).gte = new Date(filters.from);
    if (filters.to) {
      const to = new Date(filters.to);
      to.setHours(23, 59, 59, 999);
      (where.funeralDate as Prisma.DateTimeFilter).lte = to;
    }
  }
  if (filters.undertaker) where.responsibleUndertaker = filters.undertaker;
  if (filters.agent) where.agent = filters.agent;
  return prisma.deceased.findMany({
    where,
    orderBy: { funeralDate: "asc" },
  });
}

export async function getCollectedByReport(filters: ReportFilters = {}) {
  const where: Prisma.DeceasedWhereInput = {};
  if (filters.from || filters.to) {
    where.bookedInDate = {};
    if (filters.from) (where.bookedInDate as Prisma.DateTimeFilter).gte = new Date(filters.from);
    if (filters.to) {
      const to = new Date(filters.to);
      to.setHours(23, 59, 59, 999);
      (where.bookedInDate as Prisma.DateTimeFilter).lte = to;
    }
  }
  if (filters.undertaker) where.removalDoneBy = filters.undertaker;
  return prisma.deceased.findMany({
    where,
    orderBy: [{ removalDoneBy: "asc" }, { bookedInDate: "asc" }],
  });
}

export async function getDashboardStats() {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const startOfWeek = new Date();
  startOfWeek.setDate(startOfWeek.getDate() - 7);

  const [inFridge, bookedOutTotal, bookedInToday, bookedOutThisWeek, missingData, recent] =
    await Promise.all([
      prisma.deceased.count({ where: { status: "IN_FRIDGE" } }),
      prisma.deceased.count({ where: { status: "BOOKED_OUT" } }),
      prisma.deceased.count({
        where: { bookedInDate: { gte: startOfToday } },
      }),
      prisma.bookOut.count({
        where: { bookedOutOn: { gte: startOfWeek } },
      }),
      prisma.deceased.findMany({
        where: {
          status: "IN_FRIDGE",
          OR: [
            { idOrBirthCert: null },
            { dateDeceased: null },
            { responsibleUndertaker: null },
            { shelfNr: null },
          ],
        },
        select: {
          id: true,
          tagNo: true,
          fullNames: true,
          status: true,
          idOrBirthCert: true,
          dateDeceased: true,
          responsibleUndertaker: true,
          shelfNr: true,
        },
        orderBy: { tagNo: "desc" },
        take: 50,
      }),
      prisma.deceased.findMany({
        select: {
          id: true,
          tagNo: true,
          fullNames: true,
          status: true,
          responsibleUndertaker: true,
          bookedInDate: true,
        },
        orderBy: { tagNo: "desc" },
        take: 8,
      }),
    ]);

  return {
    inFridge,
    bookedOutTotal,
    bookedInToday,
    bookedOutThisWeek,
    missingData,
    recent,
  };
}

export type ReportFilters = {
  from?: string;
  to?: string;
  undertaker?: string;
  agent?: string;
};

export async function getFridgeRegister(filters: ReportFilters = {}) {
  const where: Prisma.DeceasedWhereInput = { status: "IN_FRIDGE" };
  if (filters.undertaker) where.responsibleUndertaker = filters.undertaker;
  if (filters.agent) where.agent = filters.agent;
  return prisma.deceased.findMany({
    where,
    include: { bookOut: true },
    orderBy: { tagNo: "asc" },
  });
}

export async function getBookedOutInPeriod(filters: ReportFilters = {}) {
  const where: Prisma.BookOutWhereInput = {};
  if (filters.from || filters.to) {
    where.bookedOutOn = {};
    if (filters.from) (where.bookedOutOn as Prisma.DateTimeFilter).gte = new Date(filters.from);
    if (filters.to) {
      const to = new Date(filters.to);
      to.setHours(23, 59, 59, 999);
      (where.bookedOutOn as Prisma.DateTimeFilter).lte = to;
    }
  }
  if (filters.undertaker) where.companyUndertaker = filters.undertaker;

  return prisma.bookOut.findMany({
    where,
    include: { deceased: true },
    orderBy: { bookedOutOn: "asc" },
  });
}

// ---------------------------------------------------------------------------
// POLIS — policies (P1 read-only)
// ---------------------------------------------------------------------------

export type PolicyFilters = {
  q?: string;
  agentId?: string; // PolisAgent.accessId as string
  page?: number;
};

const POLICY_PAGE_SIZE = 50;

function agentDisplayName(a: {
  firstName: string | null;
  surname: string | null;
  company: string | null;
  refCode: string | null;
}): string {
  const name = [a.firstName, a.surname].filter(Boolean).join(" ").trim();
  if (name) return name;
  if (a.company) return a.company;
  return a.refCode ?? "Unknown agent";
}

export async function getPolisAgents() {
  const agents = await prisma.polisAgent.findMany({
    orderBy: [{ surname: "asc" }, { firstName: "asc" }],
  });
  return agents.map((a) => ({
    accessId: a.accessId,
    label: agentDisplayName(a),
    area: a.area?.trim() || null,
    company: a.company?.trim() || null,
    refCode: a.refCode?.trim() || null,
  }));
}

export async function getPolisBranches() {
  const branches = await prisma.branch.findMany({
    orderBy: { name: "asc" },
  });
  return branches
    .filter((b) => b.name?.trim())
    .map((b) => ({
      accessId: b.accessId,
      name: b.name!.trim(),
    }));
}

export async function getPolicyHolders(filters: PolicyFilters = {}) {
  const page = Math.max(1, filters.page ?? 1);
  const where: Prisma.PolicyHolderWhereInput = {};

  if (filters.agentId) {
    const aid = parseInt(filters.agentId, 10);
    if (!isNaN(aid)) where.agentId = aid;
  }

  if (filters.q) {
    const q = filters.q.trim();
    where.OR = [
      { firstNames: { contains: q, mode: "insensitive" } },
      { surname: { contains: q, mode: "insensitive" } },
      { idNr: { contains: q, mode: "insensitive" } },
      { svfPolNr: { contains: q, mode: "insensitive" } },
      { agentPolNr: { contains: q, mode: "insensitive" } },
      { cellNr: { contains: q, mode: "insensitive" } },
    ];
  }

  const [total, rows, agents] = await Promise.all([
    prisma.policyHolder.count({ where }),
    prisma.policyHolder.findMany({
      where,
      include: {
        agentLinks: { take: 1, orderBy: { id: "asc" } },
      },
      orderBy: [{ surname: "asc" }, { firstNames: "asc" }],
      skip: (page - 1) * POLICY_PAGE_SIZE,
      take: POLICY_PAGE_SIZE,
    }),
    getPolisAgents(),
  ]);

  const agentMap = new Map(agents.map((a) => [a.accessId, a.label]));

  return {
    total,
    page,
    pageSize: POLICY_PAGE_SIZE,
    pageCount: Math.max(1, Math.ceil(total / POLICY_PAGE_SIZE)),
    agents,
    rows: rows.map((r) => {
      const link = r.agentLinks[0];
      return {
        id: r.id,
        accessId: r.accessId,
        svfPolNr: r.svfPolNr,
        agentPolNr: r.agentPolNr,
        firstNames: r.firstNames,
        surname: r.surname,
        fullName: [r.firstNames, r.surname].filter(Boolean).join(" ").trim() || "—",
        idNr: r.idNr,
        entryDate: r.entryDate,
        coverStart: r.coverStart,
        status: r.status,
        agentId: r.agentId,
        agentLabel: r.agentId != null ? agentMap.get(r.agentId) ?? `Agent #${r.agentId}` : null,
        deceased: link?.deceased ?? false,
        premPaid: link?.premPaid ?? false,
        lapsed: link?.lapsed ?? false,
        branch: r.branch,
        cellNr: r.cellNr,
      };
    }),
  };
}

export async function getPolicyHolder(id: number) {
  const holder = await prisma.policyHolder.findUnique({
    where: { id },
    include: {
      spouses: true,
      beneficiaries: true,
      dependants: { orderBy: { slot: "asc" } },
      agentLinks: true,
      clientPolicies: true,
      payments: { orderBy: { paymentDate: "desc" }, take: 20 },
    },
  });
  if (!holder) return null;

  let agentLabel: string | null = null;
  if (holder.agentId != null) {
    const agent = await prisma.polisAgent.findUnique({
      where: { accessId: holder.agentId },
    });
    if (agent) agentLabel = agentDisplayName(agent);
  }

  return { ...holder, agentLabel };
}

export type MemberSearchFilters = {
  q?: string;
  page?: number;
};

const SEARCH_PAGE_SIZE = 40;

export async function searchPolicyMembers(filters: MemberSearchFilters = {}) {
  const q = filters.q?.trim() ?? "";
  const page = Math.max(1, filters.page ?? 1);
  if (!q) {
    return {
      q: "",
      total: 0,
      page: 1,
      pageSize: SEARCH_PAGE_SIZE,
      pageCount: 1,
      rows: [] as Awaited<ReturnType<typeof mapSearchRow>>[],
    };
  }

  const where: Prisma.PolicyHolderWhereInput = {
    OR: [
      { firstNames: { contains: q, mode: "insensitive" } },
      { surname: { contains: q, mode: "insensitive" } },
      { idNr: { contains: q, mode: "insensitive" } },
      { svfPolNr: { contains: q, mode: "insensitive" } },
      { agentPolNr: { contains: q, mode: "insensitive" } },
      { cellNr: { contains: q, mode: "insensitive" } },
      { homeTel: { contains: q, mode: "insensitive" } },
      { address: { contains: q, mode: "insensitive" } },
      { city: { contains: q, mode: "insensitive" } },
      { email: { contains: q, mode: "insensitive" } },
    ],
  };

  const [total, rows, agents] = await Promise.all([
    prisma.policyHolder.count({ where }),
    prisma.policyHolder.findMany({
      where,
      orderBy: [{ surname: "asc" }, { firstNames: "asc" }],
      skip: (page - 1) * SEARCH_PAGE_SIZE,
      take: SEARCH_PAGE_SIZE,
    }),
    getPolisAgents(),
  ]);

  const agentMap = new Map(agents.map((a) => [a.accessId, a.label]));

  return {
    q,
    total,
    page,
    pageSize: SEARCH_PAGE_SIZE,
    pageCount: Math.max(1, Math.ceil(total / SEARCH_PAGE_SIZE)),
    rows: rows.map((r) => mapSearchRow(r, agentMap)),
  };
}

function mapSearchRow(
  r: {
    id: number;
    accessId: number;
    firstNames: string | null;
    surname: string | null;
    idNr: string | null;
    svfPolNr: string | null;
    agentPolNr: string | null;
    cellNr: string | null;
    homeTel: string | null;
    address: string | null;
    city: string | null;
    status: string | null;
    agentId: number | null;
    age: number | null;
  },
  agentMap: Map<number, string>,
) {
  return {
    id: r.id,
    accessId: r.accessId,
    firstNames: r.firstNames,
    surname: r.surname,
    fullName: [r.firstNames, r.surname].filter(Boolean).join(" ").trim() || "—",
    idNr: r.idNr,
    svfPolNr: r.svfPolNr,
    agentPolNr: r.agentPolNr,
    cellNr: r.cellNr,
    homeTel: r.homeTel,
    address: r.address,
    city: r.city,
    status: r.status,
    age: r.age,
    agentLabel: r.agentId != null ? agentMap.get(r.agentId) ?? `Agent #${r.agentId}` : null,
  };
}

export type PhoneListFilters = {
  letter?: string; // A–Z or empty for all
  agentId?: string;
};

export async function getPolicyPhoneList(filters: PhoneListFilters = {}) {
  const where: Prisma.PolicyHolderWhereInput = {};

  if (filters.agentId) {
    const aid = parseInt(filters.agentId, 10);
    if (!isNaN(aid)) where.agentId = aid;
  }

  const letter = filters.letter?.trim().toUpperCase();
  if (letter && /^[A-Z]$/.test(letter)) {
    where.surname = { startsWith: letter };
  }

  const [rows, agents] = await Promise.all([
    prisma.policyHolder.findMany({
      where,
      orderBy: [{ surname: "asc" }, { firstNames: "asc" }],
      select: {
        id: true,
        accessId: true,
        firstNames: true,
        surname: true,
        svfPolNr: true,
        agentPolNr: true,
        cellNr: true,
        homeTel: true,
        address: true,
        city: true,
        agentId: true,
        status: true,
      },
    }),
    getPolisAgents(),
  ]);

  const agentMap = new Map(agents.map((a) => [a.accessId, a.label]));

  return {
    letter: letter && /^[A-Z]$/.test(letter) ? letter : null,
    agentId: filters.agentId || null,
    agents,
    total: rows.length,
    rows: rows.map((r) => ({
      id: r.id,
      accessId: r.accessId,
      polNr: r.svfPolNr ?? r.agentPolNr ?? `P${r.accessId}`,
      firstNames: r.firstNames,
      surname: r.surname,
      mainMember: [r.firstNames, r.surname].filter(Boolean).join(" ").trim() || "—",
      cellNr: r.cellNr,
      homeTel: r.homeTel,
      address: r.address,
      city: r.city,
      status: r.status,
      agentLabel: r.agentId != null ? agentMap.get(r.agentId) ?? `Agent #${r.agentId}` : null,
    })),
  };
}

export async function getPremieCategories() {
  const [cats, premies] = await Promise.all([
    prisma.premieCategory.findMany({ orderBy: { accessId: "asc" } }),
    prisma.premie.findMany({
      distinct: ["memberCategory"],
      select: { memberCategory: true, description: true, ageStart: true, ageEnd: true },
    }),
  ]);

  const fromPremie = new Map(
    premies
      .filter((p) => p.memberCategory)
      .map((p) => [
        p.memberCategory!,
        {
          code: p.memberCategory!,
          name: p.description ?? `Category ${p.memberCategory}`,
          ageGroup:
            p.ageStart != null && p.ageEnd != null ? `${p.ageStart} - ${p.ageEnd}` : null,
        },
      ]),
  );

  const fromTable = cats.map((c) => ({
    code: String(c.accessId),
    name: c.name ?? c.catCode ?? `Category ${c.accessId}`,
    ageGroup: c.ageGroup,
    catCode: c.catCode,
  }));

  // Prefer PremieCategory labels; fill gaps from Premie.memberCategory
  const byCode = new Map(fromTable.map((c) => [c.code, c]));
  for (const [code, info] of fromPremie) {
    if (!byCode.has(code)) {
      byCode.set(code, { code, name: info.name, ageGroup: info.ageGroup, catCode: null });
    }
  }

  return [...byCode.values()].sort((a, b) => Number(a.code) - Number(b.code));
}

export async function getPremiumsAdmin(filters: { category?: string } = {}) {
  const [categories, premies] = await Promise.all([
    prisma.premieCategory.findMany({ orderBy: { accessId: "asc" } }),
    prisma.premie.findMany({
      where: filters.category ? { memberCategory: filters.category } : undefined,
      orderBy: [{ memberCategory: "asc" }, { premieCode: "asc" }],
    }),
  ]);

  const catMap = new Map(
    categories.map((c) => [
      String(c.accessId),
      {
        id: c.id,
        accessId: c.accessId,
        catCode: c.catCode,
        name: c.name,
        ageGroup: c.ageGroup,
        label: [c.catCode, c.name].filter(Boolean).join(" — ") || `Category ${c.accessId}`,
      },
    ]),
  );

  return {
    categories: categories.map((c) => ({
      id: c.id,
      accessId: c.accessId,
      catCode: c.catCode,
      name: c.name,
      ageGroup: c.ageGroup,
      label: [c.catCode, c.name].filter(Boolean).join(" — ") || `Category ${c.accessId}`,
    })),
    premies: premies.map((p) => ({
      id: p.id,
      accessId: p.accessId,
      memberCategory: p.memberCategory,
      categoryLabel:
        (p.memberCategory && catMap.get(p.memberCategory)?.label) ||
        (p.memberCategory ? `Category ${p.memberCategory}` : "—"),
      premieCode: p.premieCode,
      description: p.description,
      coverAmt: p.coverAmt,
      premieAmt: p.premieAmt,
      riskPremie: p.riskPremie,
      ageStart: p.ageStart,
      ageEnd: p.ageEnd,
      funeralCover: p.funeralCover,
    })),
    selectedCategory: filters.category ?? null,
  };
}

export async function getPremies(filters: { category?: string | null } = {}) {
  const where =
    filters.category && filters.category.trim()
      ? { memberCategory: filters.category.trim() }
      : undefined;

  const rows = await prisma.premie.findMany({
    where,
    orderBy: [{ memberCategory: "asc" }, { premieCode: "asc" }],
  });
  return rows.map((p) => ({
    accessId: p.accessId,
    premieCode: p.premieCode,
    description: p.description,
    memberCategory: p.memberCategory,
    coverAmt: p.coverAmt,
    premieAmt: p.premieAmt,
    riskPremie: p.riskPremie,
    ageStart: p.ageStart,
    ageEnd: p.ageEnd,
    label: [p.premieCode, p.description].filter(Boolean).join(" — ") || `Premie #${p.accessId}`,
  }));
}

/** Suggest join category from age at entry — member keeps this category thereafter. */
export function suggestCategoryForAge(
  age: number | null | undefined,
  categories: { code: string; ageGroup: string | null }[],
): string | null {
  if (age == null) return null;
  for (const c of categories) {
    if (!c.ageGroup) continue;
    const m = c.ageGroup.match(/(\d+)\s*-\s*(\d+)/);
    if (!m) continue;
    const start = parseInt(m[1], 10);
    const end = parseInt(m[2], 10);
    if (age >= start && age <= end) return c.code;
  }
  return null;
}

export async function getPaymentMethods() {
  const rows = await prisma.paymentMethod.findMany({ orderBy: { name: "asc" } });
  return rows.map((m) => ({
    accessId: m.accessId,
    name: m.name ?? `Method #${m.accessId}`,
  }));
}

export async function getMemberPayments(policyHolderId: number) {
  const holder = await prisma.policyHolder.findUnique({
    where: { id: policyHolderId },
    select: {
      id: true,
      accessId: true,
      firstNames: true,
      surname: true,
      svfPolNr: true,
      agentPolNr: true,
      agentId: true,
      schemeCode: true,
      category: true,
      age: true,
    },
  });
  if (!holder) return null;

  const [payments, methods, premies, agents, categories] = await Promise.all([
    prisma.payment.findMany({
      where: {
        OR: [{ policyHolderId }, { accessPolId: holder.accessId }],
      },
      orderBy: [{ paymentDate: "desc" }, { id: "desc" }],
    }),
    getPaymentMethods(),
    // Fees stay in the join category — do not re-band by current age
    getPremies({ category: holder.category }),
    getPolisAgents(),
    getPremieCategories(),
  ]);

  const methodMap = new Map(methods.map((m) => [m.accessId, m.name]));
  const premieMap = new Map(premies.map((p) => [p.accessId, p]));
  // Also resolve labels for payments that used other premies historically
  const allPremieLabels = await prisma.premie.findMany({
    select: { accessId: true, premieCode: true, description: true },
  });
  const allPremieMap = new Map(
    allPremieLabels.map((p) => [
      p.accessId,
      [p.premieCode, p.description].filter(Boolean).join(" — ") || `Premie #${p.accessId}`,
    ]),
  );
  const agentMap = new Map(agents.map((a) => [a.accessId, a.label]));
  const categoryLabel =
    categories.find((c) => c.code === holder.category)?.name ??
    (holder.category ? `Category ${holder.category}` : null);

  const totalPaid = payments.reduce((sum, p) => sum + (p.amount ?? 0), 0);

  return {
    holder: {
      ...holder,
      fullName: [holder.firstNames, holder.surname].filter(Boolean).join(" ").trim() || "Member",
      polNr: holder.svfPolNr ?? holder.agentPolNr ?? `P${holder.accessId}`,
      agentLabel:
        holder.agentId != null
          ? agentMap.get(holder.agentId) ?? `Agent #${holder.agentId}`
          : null,
      categoryLabel,
    },
    methods,
    premies,
    categories,
    totalPaid,
    payments: payments.map((p) => ({
      id: p.id,
      accessId: p.accessId,
      amount: p.amount,
      discount: p.discount,
      paymentDate: p.paymentDate,
      receiptNr: p.receiptNr,
      policyNo: p.policyNo,
      notes: p.notes,
      feeYear: p.feeYear,
      feeMonth: p.feeMonth,
      paymentMethodId: p.paymentMethodId,
      methodLabel:
        p.paymentMethodId != null
          ? methodMap.get(p.paymentMethodId) ?? `Method #${p.paymentMethodId}`
          : null,
      premieId: p.premieId,
      premieLabel:
        p.premieId != null
          ? premieMap.get(p.premieId)?.label ?? allPremieMap.get(p.premieId) ?? null
          : null,
      agentId: p.agentId,
      agentLabel: p.agentId != null ? agentMap.get(p.agentId) ?? `Agent #${p.agentId}` : null,
    })),
  };
}

export async function getRecentReceipts(limit = 50) {
  const [payments, methods, agents] = await Promise.all([
    prisma.payment.findMany({
      orderBy: [{ paymentDate: "desc" }, { id: "desc" }],
      take: limit,
      include: {
        policyHolder: {
          select: {
            id: true,
            firstNames: true,
            surname: true,
            svfPolNr: true,
            accessId: true,
          },
        },
      },
    }),
    getPaymentMethods(),
    getPolisAgents(),
  ]);

  const methodMap = new Map(methods.map((m) => [m.accessId, m.name]));
  const agentMap = new Map(agents.map((a) => [a.accessId, a.label]));

  return payments.map((p) => ({
    id: p.id,
    amount: p.amount,
    paymentDate: p.paymentDate,
    receiptNr: p.receiptNr,
    policyNo: p.policyNo,
    feeYear: p.feeYear,
    feeMonth: p.feeMonth,
    methodLabel:
      p.paymentMethodId != null
        ? methodMap.get(p.paymentMethodId) ?? `Method #${p.paymentMethodId}`
        : null,
    agentLabel: p.agentId != null ? agentMap.get(p.agentId) ?? `Agent #${p.agentId}` : null,
    memberName: p.policyHolder
      ? [p.policyHolder.firstNames, p.policyHolder.surname].filter(Boolean).join(" ").trim() || "—"
      : "—",
    policyHolderId: p.policyHolderId ?? p.policyHolder?.id ?? null,
    polNr:
      p.policyHolder?.svfPolNr ??
      p.policyNo ??
      (p.policyHolder ? `P${p.policyHolder.accessId}` : null),
  }));
}

// ---------------------------------------------------------------------------
// Mortuary invoices (Access Invoices / InvoiceItemService)
// ---------------------------------------------------------------------------

function customerLabel(c: {
  company: string | null;
  firstName: string | null;
  lastName: string | null;
  shortName: string | null;
  accessId: number;
}): string {
  if (c.company?.trim()) return c.company.trim();
  const name = [c.firstName, c.lastName].filter(Boolean).join(" ").trim();
  if (name) return name;
  if (c.shortName?.trim()) return c.shortName.trim();
  return `Customer #${c.accessId}`;
}

function lineTotal(line: {
  quantity: number | null;
  unitPrice: number | null;
  discount: number | null;
  tax: number | null;
}): number {
  const qty = line.quantity ?? 0;
  const price = line.unitPrice ?? 0;
  const discount = line.discount ?? 0;
  const tax = line.tax ?? 0;
  return Math.max(0, qty * price - discount + tax);
}

export async function getInvoiceCustomers() {
  const rows = await prisma.customer.findMany({
    orderBy: [{ company: "asc" }, { lastName: "asc" }, { firstName: "asc" }],
  });
  return rows.map((c) => ({
    accessId: c.accessId,
    label: customerLabel(c),
  }));
}

export async function getInvoiceItems() {
  const rows = await prisma.itemService.findMany({
    orderBy: [{ name: "asc" }, { itemCode: "asc" }],
  });
  return rows.map((i) => ({
    accessId: i.accessId,
    itemCode: i.itemCode,
    name: i.name,
    description: i.description,
    cost: i.cost,
    label: [i.itemCode, i.name].filter(Boolean).join(" — ") || `Item #${i.accessId}`,
  }));
}

export async function getDeceasedOptionsForInvoice(limit = 200) {
  const rows = await prisma.deceased.findMany({
    orderBy: { tagNo: "desc" },
    take: limit,
    select: {
      id: true,
      tagNo: true,
      fullNames: true,
      status: true,
      responsibleUndertaker: true,
    },
  });
  return rows.map((d) => ({
    id: d.id,
    tagNo: d.tagNo,
    fullNames: d.fullNames,
    status: d.status,
    label: `#${d.tagNo} — ${d.fullNames}${d.responsibleUndertaker ? ` (${d.responsibleUndertaker})` : ""}`,
  }));
}

export type InvoiceListFilters = {
  q?: string;
  page?: number;
};

const INVOICE_PAGE_SIZE = 40;

export async function getInvoices(filters: InvoiceListFilters = {}) {
  const page = Math.max(1, filters.page ?? 1);
  const q = filters.q?.trim();
  const where: Prisma.InvoiceWhereInput = {};

  if (q) {
    const tagNum = parseInt(q, 10);
    where.OR = [
      ...(Number.isFinite(tagNum) ? [{ tagNo: tagNum }] : []),
      { notes: { contains: q, mode: "insensitive" } },
      { removalBy: { contains: q, mode: "insensitive" } },
      {
        deceased: {
          OR: [
            { fullNames: { contains: q, mode: "insensitive" } },
            { responsibleUndertaker: { contains: q, mode: "insensitive" } },
          ],
        },
      },
    ];
  }

  const [total, rows, customers] = await Promise.all([
    prisma.invoice.count({ where }),
    prisma.invoice.findMany({
      where,
      include: {
        deceased: { select: { id: true, tagNo: true, fullNames: true } },
        lines: true,
      },
      orderBy: [{ invoiceDate: "desc" }, { id: "desc" }],
      skip: (page - 1) * INVOICE_PAGE_SIZE,
      take: INVOICE_PAGE_SIZE,
    }),
    getInvoiceCustomers(),
  ]);

  const customerMap = new Map(customers.map((c) => [c.accessId, c.label]));

  return {
    total,
    page,
    pageSize: INVOICE_PAGE_SIZE,
    pageCount: Math.max(1, Math.ceil(total / INVOICE_PAGE_SIZE)),
    rows: rows.map((inv) => {
      const amount = inv.lines.reduce((sum, line) => sum + lineTotal(line), 0);
      return {
        id: inv.id,
        accessId: inv.accessId,
        tagNo: inv.tagNo,
        invoiceDate: inv.invoiceDate,
        dueDate: inv.dueDate,
        notes: inv.notes,
        removalBy: inv.removalBy,
        deceasedId: inv.deceasedId,
        deceasedName: inv.deceased?.fullNames ?? null,
        customerLabel:
          inv.customerId != null
            ? customerMap.get(inv.customerId) ?? `Customer #${inv.customerId}`
            : null,
        lineCount: inv.lines.length,
        amount,
      };
    }),
  };
}

export async function getInvoice(id: number) {
  const inv = await prisma.invoice.findUnique({
    where: { id },
    include: {
      deceased: {
        select: {
          id: true,
          tagNo: true,
          fullNames: true,
          responsibleUndertaker: true,
          status: true,
        },
      },
      lines: { orderBy: { id: "asc" } },
    },
  });
  if (!inv) return null;

  const [customers, items] = await Promise.all([getInvoiceCustomers(), getInvoiceItems()]);
  const customerMap = new Map(customers.map((c) => [c.accessId, c.label]));
  const itemMap = new Map(items.map((i) => [i.accessId, i]));

  const lines = inv.lines.map((line) => {
    const item = line.itemId != null ? itemMap.get(line.itemId) : null;
    return {
      id: line.id,
      itemId: line.itemId,
      itemLabel: item?.label ?? (line.itemId != null ? `Item #${line.itemId}` : "—"),
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      discount: line.discount,
      tax: line.tax,
      notes: line.notes,
      total: lineTotal(line),
    };
  });

  const amount = lines.reduce((sum, line) => sum + line.total, 0);

  return {
    id: inv.id,
    accessId: inv.accessId,
    tagNo: inv.tagNo,
    invoiceDate: inv.invoiceDate,
    dueDate: inv.dueDate,
    notes: inv.notes,
    removalBy: inv.removalBy,
    employeeId: inv.employeeId,
    customerId: inv.customerId,
    customerLabel:
      inv.customerId != null
        ? customerMap.get(inv.customerId) ?? `Customer #${inv.customerId}`
        : null,
    deceased: inv.deceased,
    lines,
    amount,
  };
}

// ---------------------------------------------------------------------------
// Policy reports (P8)
// ---------------------------------------------------------------------------

export type PolicyReportFilters = {
  agentId?: string;
  year?: string;
};

function parseAgentId(raw?: string): number | null {
  if (!raw) return null;
  const n = parseInt(raw, 10);
  return Number.isFinite(n) ? n : null;
}

function paymentYearMonth(p: {
  feeYear: number | null;
  feeMonth: number | null;
  paymentDate: Date | null;
  rawJson?: string | null;
}): { year: number; month: number } | null {
  if (p.feeYear != null && p.feeMonth != null && p.feeMonth >= 1 && p.feeMonth <= 12) {
    return { year: p.feeYear, month: p.feeMonth };
  }
  // Access legacy: JaMa = year * 10 + month (e.g. 20267 → 2026 / Jul)
  if (p.rawJson) {
    try {
      const raw = JSON.parse(p.rawJson) as { JaMa?: number | string | null };
      const jama = typeof raw.JaMa === "string" ? Number(raw.JaMa) : raw.JaMa;
      if (jama != null && Number.isFinite(jama) && jama >= 19001) {
        const year = Math.floor(jama / 10);
        const month = jama % 10;
        // Some exports use YYYYMM (6 digits)
        if (jama >= 190001 && jama <= 299912) {
          const y = Math.floor(jama / 100);
          const m = jama % 100;
          if (m >= 1 && m <= 12) return { year: y, month: m };
        }
        if (month >= 1 && month <= 9 && year >= 1900 && year <= 2100) {
          return { year, month };
        }
      }
    } catch {
      /* ignore */
    }
  }
  if (p.paymentDate) {
    const d = new Date(p.paymentDate);
    if (!isNaN(d.getTime())) {
      return { year: d.getFullYear(), month: d.getMonth() + 1 };
    }
  }
  if (p.feeYear != null) {
    return {
      year: p.feeYear,
      month: p.feeMonth && p.feeMonth >= 1 && p.feeMonth <= 12 ? p.feeMonth : 1,
    };
  }
  return null;
}

/** Annual Members Payments — Insured / Policy # / Premie / Jan–Dec */
export async function getAnnualMembersPaymentsReport(filters: PolicyReportFilters = {}) {
  const agentId = parseAgentId(filters.agentId);
  const year = filters.year ? parseInt(filters.year, 10) : new Date().getFullYear();
  const agents = await getPolisAgents();
  const agentMap = new Map(agents.map((a) => [a.accessId, a.label]));

  if (agentId == null) {
    return {
      requiresAgent: true as const,
      year,
      agents,
      agentLabel: null,
      rows: [] as never[],
    };
  }

  const holders = await prisma.policyHolder.findMany({
    where: { agentId },
    select: {
      id: true,
      accessId: true,
      firstNames: true,
      surname: true,
      svfPolNr: true,
      agentPolNr: true,
      schemeCode: true,
      category: true,
    },
    orderBy: [{ surname: "asc" }, { firstNames: "asc" }],
  });

  const accessIds = holders.map((h) => h.accessId);
  const holderIds = holders.map((h) => h.id);

  const [payments, premies] = await Promise.all([
    prisma.payment.findMany({
      where: {
        OR: [{ policyHolderId: { in: holderIds } }, { accessPolId: { in: accessIds } }],
      },
      select: {
        policyHolderId: true,
        accessPolId: true,
        amount: true,
        feeYear: true,
        feeMonth: true,
        paymentDate: true,
        premieId: true,
        policyNo: true,
        rawJson: true,
      },
    }),
    prisma.premie.findMany({
      select: { accessId: true, premieCode: true, description: true, premieAmt: true },
    }),
  ]);

  const premieMap = new Map(premies.map((p) => [p.accessId, p]));
  const byHolder = new Map<number, typeof payments>();
  for (const pay of payments) {
    let hid = pay.policyHolderId;
    if (hid == null && pay.accessPolId != null) {
      const h = holders.find((x) => x.accessId === pay.accessPolId);
      hid = h?.id ?? null;
    }
    if (hid == null) continue;
    if (!byHolder.has(hid)) byHolder.set(hid, []);
    byHolder.get(hid)!.push(pay);
  }

  const rows = holders.map((h) => {
    const months = Array.from({ length: 12 }, () => 0);
    let premieLabel = "—";
    let lastPremieId: number | null = null;
    for (const pay of byHolder.get(h.id) ?? []) {
      const ym = paymentYearMonth(pay);
      if (!ym || ym.year !== year) continue;
      months[ym.month - 1] += pay.amount ?? 0;
      if (pay.premieId != null) lastPremieId = pay.premieId;
    }
    if (lastPremieId != null) {
      const pr = premieMap.get(lastPremieId);
      premieLabel = pr
        ? [pr.premieCode, pr.description].filter(Boolean).join(" — ") || `Premie #${lastPremieId}`
        : `Premie #${lastPremieId}`;
    }
    const yearTotal = months.reduce((s, n) => s + n, 0);
    return {
      id: h.id,
      insured: [h.firstNames, h.surname].filter(Boolean).join(" ").trim() || "—",
      policyNo: h.svfPolNr ?? h.agentPolNr ?? `P${h.accessId}`,
      premieLabel,
      months,
      yearTotal,
    };
  });

  return {
    requiresAgent: false as const,
    year,
    agents,
    agentId,
    agentLabel: agentMap.get(agentId) ?? `Agent #${agentId}`,
    rows,
  };
}

/** Policies for Agent — member list with flags */
export async function getPoliciesForAgentReport(filters: PolicyReportFilters = {}) {
  const agentId = parseAgentId(filters.agentId);
  const agents = await getPolisAgents();
  const agentMap = new Map(agents.map((a) => [a.accessId, a.label]));

  if (agentId == null) {
    return {
      requiresAgent: true as const,
      agents,
      agentLabel: null,
      rows: [] as never[],
    };
  }

  const holders = await prisma.policyHolder.findMany({
    where: { agentId },
    include: { agentLinks: { take: 1, orderBy: { id: "asc" } } },
    orderBy: [{ surname: "asc" }, { firstNames: "asc" }],
  });

  return {
    requiresAgent: false as const,
    agents,
    agentId,
    agentLabel: agentMap.get(agentId) ?? `Agent #${agentId}`,
    rows: holders.map((h) => {
      const link = h.agentLinks[0];
      return {
        id: h.id,
        svfPolNr: h.svfPolNr,
        agentPolNr: h.agentPolNr,
        insured: [h.firstNames, h.surname].filter(Boolean).join(" ").trim() || "—",
        idNr: h.idNr,
        entryDate: h.entryDate,
        coverStart: h.coverStart,
        status: h.status,
        deceased: link?.deceased ?? false,
        premPaid: link?.premPaid ?? false,
        lapsed: link?.lapsed ?? false,
      };
    }),
  };
}

/** Policy Paid Summary — counts paid / unpaid / lapsed for an agent */
export async function getPolicyPaidSummaryReport(filters: PolicyReportFilters = {}) {
  const agentId = parseAgentId(filters.agentId);
  const agents = await getPolisAgents();
  const agentMap = new Map(agents.map((a) => [a.accessId, a.label]));

  if (agentId == null) {
    return {
      requiresAgent: true as const,
      agents,
      agentLabel: null,
      summary: null,
      rows: [] as never[],
    };
  }

  const holders = await prisma.policyHolder.findMany({
    where: { agentId },
    include: { agentLinks: { take: 1, orderBy: { id: "asc" } } },
    orderBy: [{ surname: "asc" }, { firstNames: "asc" }],
  });

  let paid = 0;
  let unpaid = 0;
  let lapsed = 0;
  let deceased = 0;

  const rows = holders.map((h) => {
    const link = h.agentLinks[0];
    const premPaid = link?.premPaid ?? false;
    const isLapsed = link?.lapsed ?? false;
    const isDeceased = link?.deceased ?? false;
    if (isDeceased) deceased++;
    else if (isLapsed) lapsed++;
    else if (premPaid) paid++;
    else unpaid++;
    return {
      id: h.id,
      policyNo: h.svfPolNr ?? h.agentPolNr ?? `P${h.accessId}`,
      insured: [h.firstNames, h.surname].filter(Boolean).join(" ").trim() || "—",
      premPaid,
      lapsed: isLapsed,
      deceased: isDeceased,
      status: h.status,
    };
  });

  return {
    requiresAgent: false as const,
    agents,
    agentId,
    agentLabel: agentMap.get(agentId) ?? `Agent #${agentId}`,
    summary: {
      total: holders.length,
      paid,
      unpaid,
      lapsed,
      deceased,
    },
    rows,
  };
}

/** Dependants Over 21 — from Over21Record + live dependants aged 21+ */
export async function getDependantsOver21Report(filters: PolicyReportFilters = {}) {
  const agentId = parseAgentId(filters.agentId);
  const agents = await getPolisAgents();
  const agentMap = new Map(agents.map((a) => [a.accessId, a.label]));

  const [imported, liveDeps] = await Promise.all([
    prisma.over21Record.findMany({
      include: {
        policyHolder: {
          select: {
            id: true,
            agentId: true,
            firstNames: true,
            surname: true,
            svfPolNr: true,
            agentPolNr: true,
          },
        },
      },
      orderBy: { id: "asc" },
    }),
    prisma.policyDependant.findMany({
      where: {
        OR: [{ age: { gte: 21 } }, { dateOfBirth: { not: null } }],
        inUse: { not: false },
      },
      include: {
        policyHolder: {
          select: {
            id: true,
            agentId: true,
            firstNames: true,
            surname: true,
            svfPolNr: true,
            agentPolNr: true,
          },
        },
      },
    }),
  ]);

  type Row = {
    id: string;
    policyNo: string;
    mainMember: string;
    agentPolNr: string | null;
    dependant: string;
    dependantId: string | null;
    age: number | null;
    notes: string | null;
    agentId: number | null;
    agentLabel: string | null;
    source: "imported" | "live";
  };

  const rows: Row[] = [];

  for (const r of imported) {
    const aid = r.policyHolder?.agentId ?? null;
    if (agentId != null && aid !== agentId) continue;
    rows.push({
      id: `imp-${r.id}`,
      policyNo: r.svfPolNr ?? r.policyHolder?.svfPolNr ?? r.policyHolder?.agentPolNr ?? "—",
      mainMember:
        r.mainMember ??
        ([r.policyHolder?.firstNames, r.policyHolder?.surname].filter(Boolean).join(" ").trim() ||
          "—"),
      agentPolNr: r.agentPolNr ?? r.policyHolder?.agentPolNr ?? null,
      dependant: r.dependant ?? "—",
      dependantId: r.dependantId,
      age: r.age,
      notes: r.notes,
      agentId: aid,
      agentLabel: aid != null ? agentMap.get(aid) ?? `Agent #${aid}` : null,
      source: "imported",
    });
  }

  const now = new Date();
  for (const d of liveDeps) {
    const aid = d.policyHolder.agentId;
    if (agentId != null && aid !== agentId) continue;
    let age = d.age;
    if (age == null && d.dateOfBirth) {
      const b = new Date(d.dateOfBirth);
      if (!isNaN(b.getTime())) {
        age = now.getFullYear() - b.getFullYear();
        const m = now.getMonth() - b.getMonth();
        if (m < 0 || (m === 0 && now.getDate() < b.getDate())) age--;
      }
    }
    if (age == null || age < 21) continue;
    rows.push({
      id: `live-${d.id}`,
      policyNo: d.policyHolder.svfPolNr ?? d.policyHolder.agentPolNr ?? "—",
      mainMember:
        [d.policyHolder.firstNames, d.policyHolder.surname].filter(Boolean).join(" ").trim() || "—",
      agentPolNr: d.policyHolder.agentPolNr,
      dependant: [d.firstName, d.surname].filter(Boolean).join(" ").trim() || "—",
      dependantId: d.idNr,
      age,
      notes: d.notes,
      agentId: aid,
      agentLabel: aid != null ? agentMap.get(aid) ?? `Agent #${aid}` : null,
      source: "live",
    });
  }

  rows.sort((a, b) => a.mainMember.localeCompare(b.mainMember) || a.dependant.localeCompare(b.dependant));

  return {
    requiresAgent: false as const,
    agents,
    agentId,
    agentLabel: agentId != null ? agentMap.get(agentId) ?? `Agent #${agentId}` : null,
    rows,
  };
}

