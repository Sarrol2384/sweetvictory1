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
  const [inFridge, bookedOutTotal, all] = await Promise.all([
    prisma.deceased.count({ where: { status: "IN_FRIDGE" } }),
    prisma.deceased.count({ where: { status: "BOOKED_OUT" } }),
    prisma.deceased.findMany({
      include: { bookOut: true },
      orderBy: { tagNo: "desc" },
    }),
  ]);

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const startOfWeek = new Date();
  startOfWeek.setDate(startOfWeek.getDate() - 7);

  const bookedInToday = all.filter(
    (d) => d.bookedInDate && new Date(d.bookedInDate) >= startOfToday,
  ).length;

  const bookedOutThisWeek = all.filter(
    (d) => d.bookOut?.bookedOutOn && new Date(d.bookOut.bookedOutOn) >= startOfWeek,
  ).length;

  // Missing data: in-fridge records lacking key fields
  const missingData = all.filter(
    (d) =>
      d.status === "IN_FRIDGE" &&
      (!d.idOrBirthCert || !d.dateDeceased || !d.responsibleUndertaker || !d.shelfNr),
  );

  const recent = all.slice(0, 8);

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
