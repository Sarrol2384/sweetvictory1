import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const Gender = { MALE: "MALE", FEMALE: "FEMALE", UNKNOWN: "UNKNOWN" } as const;
const DeceasedStatus = { IN_FRIDGE: "IN_FRIDGE", BOOKED_OUT: "BOOKED_OUT" } as const;

const undertakers = [
  "Sweet Victory Funerals",
  "Seacrest Funerals",
  "Kouter Funerals",
  "Eikestad Funerals",
  "Restoration Funeral Services",
  "Robertson Funerals",
  "Colville Funerals",
  "Classique Community Funerals",
  "Jansen Family Funerals",
  "Ashley Funeral Services",
  "Psalm Funerals",
  "Cedar",
  "Martin and Sons",
];

const agents = [
  "Victor Petersen",
  "Lizelma Mortlock",
  "Theo Fisher",
  "Charmaine Fisher",
  "Classique Community",
];

const clients = [
  "Sweet Victory Funerals",
  "Seacrest Funerals",
  "Kouter Funerals",
  "Eikestad Funerals",
  "Jansen Family Funerals",
];

const collectPlaces = [
  "Hospital - Elsies Day Hospital",
  "Hospital - Tygerberg",
  "Hospital - Karl Bremer",
  "State Mortuary - Salt River",
  "Residence",
  "Old Age Home",
  "Unknown",
];

type GenderValue = (typeof Gender)[keyof typeof Gender];
type StatusValue = (typeof DeceasedStatus)[keyof typeof DeceasedStatus];

type SeedDeceased = {
  tagNo: number;
  fullNames: string;
  idOrBirthCert?: string;
  gender: GenderValue;
  dateDeceased: string;
  ageAtDeath?: number;
  collectPlace?: string;
  streetAddress?: string;
  area?: string;
  removalDoneBy?: string;
  agent?: string;
  responsibleUndertaker?: string;
  shelfNr?: string;
  bookedInBy?: string;
  bookedInDate?: string;
  cremationOnly?: boolean;
  abridgedDeathCert?: boolean;
  status: StatusValue;
  bookedOutOn?: string;
  vehicleRegNr?: string;
  dispatched?: boolean;
  notes?: string;
  nok?: { name: string; relation?: string; contactTel?: string; address?: string };
};

const records: SeedDeceased[] = [
  {
    tagNo: 8295,
    fullNames: "Ronald Arthur Cleophas",
    idOrBirthCert: "5612065111087",
    gender: Gender.MALE,
    dateDeceased: "2026-06-03",
    ageAtDeath: 70,
    collectPlace: "Hospital - Elsies Day Hospital",
    streetAddress: "Industrie Street, Bellville",
    removalDoneBy: "Seacrest Funerals",
    agent: "Seacrest Funerals",
    responsibleUndertaker: "Seacrest Funerals",
    shelfNr: "A12",
    bookedInBy: "Lizelma Mortlock",
    bookedInDate: "2026-06-03",
    status: DeceasedStatus.IN_FRIDGE,
    nok: { name: "Sandra Cleophas", relation: "Spouse", contactTel: "082 555 1290" },
  },
  {
    tagNo: 8287,
    fullNames: "Rosaline Rhoda",
    idOrBirthCert: "4408120145082",
    gender: Gender.FEMALE,
    dateDeceased: "2026-06-02",
    ageAtDeath: 81,
    collectPlace: "Residence",
    streetAddress: "14 Protea Road, Kuils River",
    removalDoneBy: "Kouter Funerals",
    agent: "Victor Petersen",
    responsibleUndertaker: "Kouter Funerals",
    shelfNr: "B03",
    bookedInBy: "Victor Petersen",
    bookedInDate: "2026-06-02",
    status: DeceasedStatus.IN_FRIDGE,
    nok: { name: "Daniel Rhoda", relation: "Son", contactTel: "071 880 4521" },
  },
  {
    tagNo: 8286,
    fullNames: "Snethemba Tolobisa",
    gender: Gender.MALE,
    dateDeceased: "2026-06-02",
    ageAtDeath: 34,
    collectPlace: "Hospital - Tygerberg",
    area: "Khayelitsha",
    removalDoneBy: "Eikestad Funerals",
    agent: "Theo Fisher",
    responsibleUndertaker: "Eikestad Funerals",
    shelfNr: "C07",
    bookedInBy: "Victor Petersen",
    bookedInDate: "2026-06-02",
    status: DeceasedStatus.IN_FRIDGE,
  },
  {
    tagNo: 8285,
    fullNames: "Ronnie Abraham Lewack",
    idOrBirthCert: "5901155028081",
    gender: Gender.MALE,
    dateDeceased: "2026-06-01",
    ageAtDeath: 67,
    collectPlace: "Hospital - Karl Bremer",
    streetAddress: "8 Disa Avenue, Belhar",
    removalDoneBy: "Seacrest Funerals",
    agent: "Seacrest Funerals",
    responsibleUndertaker: "Seacrest Funerals",
    shelfNr: "A05",
    bookedInBy: "Lizelma Mortlock",
    bookedInDate: "2026-06-01",
    status: DeceasedStatus.IN_FRIDGE,
    nok: { name: "Maria Lewack", relation: "Spouse", contactTel: "083 221 7788" },
  },
  {
    tagNo: 8284,
    fullNames: "Ramzen De Boer",
    gender: Gender.MALE,
    dateDeceased: "2026-06-01",
    ageAtDeath: 52,
    collectPlace: "State Mortuary - Salt River",
    removalDoneBy: "Restoration Funeral Services",
    agent: "Victor Petersen",
    responsibleUndertaker: "Restoration Funeral Services",
    shelfNr: "D01",
    bookedInBy: "Victor Petersen",
    bookedInDate: "2026-06-01",
    status: DeceasedStatus.IN_FRIDGE,
  },
  {
    tagNo: 8283,
    fullNames: "Ivan Sedgwicks",
    idOrBirthCert: "6705220189083",
    gender: Gender.MALE,
    dateDeceased: "2026-05-31",
    ageAtDeath: 58,
    collectPlace: "Residence",
    streetAddress: "27 Aster Street, Ravensmead",
    removalDoneBy: "Seacrest Funerals",
    agent: "Seacrest Funerals",
    responsibleUndertaker: "Seacrest Funerals",
    shelfNr: "A08",
    bookedInBy: "Lizelma Mortlock",
    bookedInDate: "2026-05-31",
    status: DeceasedStatus.IN_FRIDGE,
    cremationOnly: true,
  },
  {
    tagNo: 8282,
    fullNames: "Randall Hendrik Robertson",
    idOrBirthCert: "5503185122080",
    gender: Gender.MALE,
    dateDeceased: "2026-05-29",
    ageAtDeath: 71,
    collectPlace: "Hospital - Tygerberg",
    streetAddress: "3 Lily Lane, Parow",
    removalDoneBy: "Robertson Funerals",
    agent: "Victor Petersen",
    responsibleUndertaker: "Robertson Funerals",
    shelfNr: "B11",
    bookedInBy: "Victor Petersen",
    bookedInDate: "2026-05-29",
    status: DeceasedStatus.IN_FRIDGE,
    nok: { name: "Glenda Robertson", relation: "Daughter", contactTel: "072 445 9012" },
  },
  {
    tagNo: 8281,
    fullNames: "Devon Coville",
    gender: Gender.MALE,
    dateDeceased: "2026-05-29",
    ageAtDeath: 45,
    collectPlace: "Residence",
    removalDoneBy: "Colville Funerals",
    agent: "Theo Fisher",
    responsibleUndertaker: "Colville Funerals",
    shelfNr: "C02",
    bookedInBy: "Victor Petersen",
    bookedInDate: "2026-05-29",
    status: DeceasedStatus.IN_FRIDGE,
  },
  {
    tagNo: 8280,
    fullNames: "Marilyn Jane De Villiers",
    idOrBirthCert: "6011090066089",
    gender: Gender.FEMALE,
    dateDeceased: "2026-05-31",
    ageAtDeath: 65,
    collectPlace: "Old Age Home",
    streetAddress: "Huis Luckhoff, Bellville",
    removalDoneBy: "Sweet Victory Funerals",
    agent: "Victor Petersen",
    responsibleUndertaker: "Sweet Victory Funerals",
    shelfNr: "B07",
    bookedInBy: "Victor Petersen",
    bookedInDate: "2026-05-31",
    status: DeceasedStatus.IN_FRIDGE,
    nok: { name: "Pieter De Villiers", relation: "Son", contactTel: "084 110 2345" },
  },
  {
    tagNo: 8279,
    fullNames: "Helena Williams",
    idOrBirthCert: "5208140077084",
    gender: Gender.FEMALE,
    dateDeceased: "2026-05-30",
    ageAtDeath: 73,
    collectPlace: "Hospital - Karl Bremer",
    streetAddress: "19 Rose Street, Elsies River",
    removalDoneBy: "Sweet Victory Funerals",
    agent: "Victor Petersen",
    responsibleUndertaker: "Sweet Victory Funerals",
    shelfNr: "A02",
    bookedInBy: "Lizelma Mortlock",
    bookedInDate: "2026-05-30",
    status: DeceasedStatus.IN_FRIDGE,
  },
  {
    tagNo: 8278,
    fullNames: "Samuel Lottriet",
    gender: Gender.MALE,
    dateDeceased: "2026-05-29",
    ageAtDeath: 60,
    collectPlace: "State Mortuary - Salt River",
    removalDoneBy: "Restoration Funeral Services",
    agent: "Victor Petersen",
    responsibleUndertaker: "Restoration Funeral Services",
    shelfNr: "D04",
    bookedInBy: "Victor Petersen",
    bookedInDate: "2026-05-29",
    status: DeceasedStatus.IN_FRIDGE,
  },
  {
    tagNo: 8277,
    fullNames: "Della Laura Kriel",
    idOrBirthCert: "4912230055086",
    gender: Gender.FEMALE,
    dateDeceased: "2026-05-29",
    ageAtDeath: 76,
    collectPlace: "Residence",
    streetAddress: "5 Jasmine Close, Brackenfell",
    removalDoneBy: "Sweet Victory Funerals",
    agent: "Charmaine Fisher",
    responsibleUndertaker: "Sweet Victory Funerals",
    shelfNr: "B01",
    bookedInBy: "Victor Petersen",
    bookedInDate: "2026-05-29",
    status: DeceasedStatus.IN_FRIDGE,
    nok: { name: "Andrew Kriel", relation: "Spouse", contactTel: "082 909 1122" },
  },
  {
    tagNo: 8276,
    fullNames: "Clarence Samuels",
    gender: Gender.MALE,
    dateDeceased: "2026-05-28",
    ageAtDeath: 49,
    collectPlace: "Hospital - Tygerberg",
    removalDoneBy: "Cedar",
    agent: "Theo Fisher",
    responsibleUndertaker: "Cedar",
    shelfNr: "C05",
    bookedInBy: "Victor Petersen",
    bookedInDate: "2026-05-28",
    status: DeceasedStatus.IN_FRIDGE,
  },
  {
    tagNo: 8275,
    fullNames: "Freddy Jones",
    gender: Gender.MALE,
    dateDeceased: "2026-05-28",
    ageAtDeath: 55,
    collectPlace: "Residence",
    removalDoneBy: "Eikestad Funerals",
    agent: "Victor Petersen",
    responsibleUndertaker: "Eikestad Funerals",
    shelfNr: "A10",
    bookedInBy: "Victor Petersen",
    bookedInDate: "2026-05-28",
    status: DeceasedStatus.IN_FRIDGE,
  },
  {
    tagNo: 8274,
    fullNames: "Johanna Daniels",
    idOrBirthCert: "5102110099081",
    gender: Gender.FEMALE,
    dateDeceased: "2026-05-28",
    ageAtDeath: 75,
    collectPlace: "Old Age Home",
    removalDoneBy: "Jansen Family Funerals",
    agent: "Victor Petersen",
    responsibleUndertaker: "Jansen Family Funerals",
    shelfNr: "B09",
    bookedInBy: "Victor Petersen",
    bookedInDate: "2026-05-28",
    status: DeceasedStatus.IN_FRIDGE,
  },
  {
    tagNo: 8273,
    fullNames: "Melinda Jacobs",
    gender: Gender.FEMALE,
    dateDeceased: "2026-05-28",
    ageAtDeath: 41,
    collectPlace: "Hospital - Karl Bremer",
    removalDoneBy: "Classique Community Funerals",
    agent: "Classique Community",
    responsibleUndertaker: "Classique Community Funerals",
    shelfNr: "C09",
    bookedInBy: "Victor Petersen",
    bookedInDate: "2026-05-28",
    status: DeceasedStatus.IN_FRIDGE,
  },
  {
    tagNo: 8271,
    fullNames: "Lenny Benjamin Andreas Kriel",
    idOrBirthCert: "4607075033087",
    gender: Gender.MALE,
    dateDeceased: "2026-05-28",
    ageAtDeath: 79,
    collectPlace: "State Mortuary - Salt River",
    streetAddress: "Restoration Funeral Services",
    removalDoneBy: "Restoration Funeral Services",
    agent: "Victor Petersen",
    responsibleUndertaker: "Restoration Funeral Services",
    shelfNr: "D06",
    bookedInBy: "Victor Petersen",
    bookedInDate: "2026-05-28",
    status: DeceasedStatus.IN_FRIDGE,
  },
  // Booked-out records (history for reports)
  {
    tagNo: 8260,
    fullNames: "Christopher Adolf",
    idOrBirthCert: "5004015099083",
    gender: Gender.MALE,
    dateDeceased: "2026-05-01",
    ageAtDeath: 76,
    collectPlace: "Hospital - Tygerberg",
    removalDoneBy: "Psalm Funerals",
    agent: "Victor Petersen",
    responsibleUndertaker: "Psalm Funerals",
    bookedInBy: "Victor Petersen",
    bookedInDate: "2026-04-19",
    status: DeceasedStatus.BOOKED_OUT,
    bookedOutOn: "2026-05-01",
    vehicleRegNr: "CA 123-456",
    dispatched: true,
  },
  {
    tagNo: 8255,
    fullNames: "Aletta Benson",
    gender: Gender.FEMALE,
    dateDeceased: "2026-05-02",
    ageAtDeath: 68,
    collectPlace: "Residence",
    removalDoneBy: "Ashley Funeral Services",
    agent: "Victor Petersen",
    responsibleUndertaker: "Ashley Funeral Services",
    bookedInBy: "Victor Petersen",
    bookedInDate: "2026-04-25",
    status: DeceasedStatus.BOOKED_OUT,
    bookedOutOn: "2026-05-02",
    vehicleRegNr: "CY 778-221",
    dispatched: true,
  },
  {
    tagNo: 8248,
    fullNames: "Willem Adams",
    idOrBirthCert: "4811120044082",
    gender: Gender.MALE,
    dateDeceased: "2026-05-02",
    ageAtDeath: 77,
    collectPlace: "State Mortuary - Salt River",
    removalDoneBy: "Martin and Sons",
    agent: "Victor Petersen",
    responsibleUndertaker: "Martin and Sons",
    bookedInBy: "Victor Petersen",
    bookedInDate: "2026-04-19",
    status: DeceasedStatus.BOOKED_OUT,
    bookedOutOn: "2026-05-02",
    vehicleRegNr: "CAA 9921",
    dispatched: true,
    cremationOnly: true,
  },
];

function daysBetween(a: Date, b: Date): number {
  const ms = b.getTime() - a.getTime();
  return Math.max(0, Math.round(ms / (1000 * 60 * 60 * 24)));
}

async function main() {
  console.log("Clearing existing data...");
  await prisma.bookOut.deleteMany();
  await prisma.nextOfKin.deleteMany();
  await prisma.deceased.deleteMany();
  await prisma.undertaker.deleteMany();
  await prisma.agent.deleteMany();
  await prisma.client.deleteMany();
  await prisma.collectPlace.deleteMany();

  console.log("Seeding lookups...");
  await prisma.undertaker.createMany({ data: undertakers.map((name) => ({ name })) });
  await prisma.agent.createMany({ data: agents.map((name) => ({ name })) });
  await prisma.client.createMany({ data: clients.map((name) => ({ name })) });
  await prisma.collectPlace.createMany({ data: collectPlaces.map((name) => ({ name })) });

  console.log("Seeding deceased records...");
  for (const r of records) {
    const deceased = await prisma.deceased.create({
      data: {
        tagNo: r.tagNo,
        status: r.status,
        fullNames: r.fullNames,
        idOrBirthCert: r.idOrBirthCert,
        gender: r.gender,
        dateDeceased: r.dateDeceased ? new Date(r.dateDeceased) : null,
        ageAtDeath: r.ageAtDeath,
        collectPlace: r.collectPlace,
        streetAddress: r.streetAddress,
        area: r.area,
        shelfNr: r.shelfNr,
        removalDoneBy: r.removalDoneBy,
        agent: r.agent,
        responsibleUndertaker: r.responsibleUndertaker,
        cremationOnly: r.cremationOnly ?? false,
        abridgedDeathCert: r.abridgedDeathCert ?? false,
        bookedInBy: r.bookedInBy,
        bookedInDate: r.bookedInDate ? new Date(r.bookedInDate) : null,
        funeralDate:
          r.status === DeceasedStatus.IN_FRIDGE && r.tagNo % 3 === 0
            ? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
            : null,
        paid: r.tagNo % 4 === 0,
        notes: r.notes,
        nextOfKin: r.nok
          ? {
              create: {
                name: r.nok.name,
                relation: r.nok.relation,
                contactTel: r.nok.contactTel,
                address: r.nok.address,
              },
            }
          : undefined,
      },
    });

    if (r.status === DeceasedStatus.BOOKED_OUT && r.bookedOutOn) {
      const inOn = r.bookedInDate ? new Date(r.bookedInDate) : new Date(r.bookedOutOn);
      const outOn = new Date(r.bookedOutOn);
      await prisma.bookOut.create({
        data: {
          deceasedId: deceased.id,
          companyUndertaker: r.responsibleUndertaker,
          bookedInOn: inOn,
          bookedOutOn: outOn,
          daysIn: daysBetween(inOn, outOn),
          vehicleRegNr: r.vehicleRegNr,
          dispatched: r.dispatched ?? false,
          bookOutForCremation: r.cremationOnly ?? false,
          bookedOutBy: "Victor Petersen",
        },
      });
    }
  }

  console.log("Seed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
