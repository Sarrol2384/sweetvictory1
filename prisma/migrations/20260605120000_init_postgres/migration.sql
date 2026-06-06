-- CreateTable
CREATE TABLE "Deceased" (
    "id" SERIAL NOT NULL,
    "tagNo" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'IN_FRIDGE',
    "paid" BOOLEAN NOT NULL DEFAULT false,
    "fullNames" TEXT NOT NULL,
    "idOrBirthCert" TEXT,
    "gender" TEXT NOT NULL DEFAULT 'UNKNOWN',
    "dateDeceased" TIMESTAMP(3),
    "ageAtDeath" INTEGER,
    "causeOfDeath" TEXT,
    "maritalStatus" TEXT,
    "collectPlace" TEXT,
    "streetAddress" TEXT,
    "area" TEXT,
    "propertyWithBody" TEXT,
    "shelfNr" TEXT,
    "removalDoneBy" TEXT,
    "agent" TEXT,
    "responsibleUndertaker" TEXT,
    "wcNr" TEXT,
    "deathCertNr" TEXT,
    "burialOrderNr" TEXT,
    "noticeOfDeathBI" TEXT,
    "abridgedDeathCert" BOOLEAN NOT NULL DEFAULT false,
    "cremationOnly" BOOLEAN NOT NULL DEFAULT false,
    "funeralDate" TIMESTAMP(3),
    "bookedInBy" TEXT,
    "bookedInDate" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Deceased_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NextOfKin" (
    "id" SERIAL NOT NULL,
    "deceasedId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "idNr" TEXT,
    "address" TEXT,
    "contactTel" TEXT,
    "relation" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "NextOfKin_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BookOut" (
    "id" SERIAL NOT NULL,
    "deceasedId" INTEGER NOT NULL,
    "companyUndertaker" TEXT,
    "bookedInOn" TIMESTAMP(3),
    "bookedOutOn" TIMESTAMP(3),
    "daysIn" INTEGER,
    "companyRep" TEXT,
    "contactNr" TEXT,
    "vehicleRegNr" TEXT,
    "dispatched" BOOLEAN NOT NULL DEFAULT false,
    "bookOutForCremation" BOOLEAN NOT NULL DEFAULT false,
    "bookedOutBy" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BookOut_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Transfer" (
    "id" SERIAL NOT NULL,
    "deceasedId" INTEGER NOT NULL,
    "transferType" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'STARTED',
    "fromUndertaker" TEXT,
    "toUndertaker" TEXT,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finalizedAt" TIMESTAMP(3),
    "bookedOutAt" TIMESTAMP(3),
    "notes" TEXT,
    "handledBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Transfer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BodyMovement" (
    "id" SERIAL NOT NULL,
    "deceasedId" INTEGER NOT NULL,
    "movedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fromLocation" TEXT,
    "toLocation" TEXT,
    "reason" TEXT,
    "handledBy" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BodyMovement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Undertaker" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "Undertaker_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Agent" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "Agent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Client" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "Client_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CollectPlace" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "CollectPlace_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Deceased_tagNo_key" ON "Deceased"("tagNo");

-- CreateIndex
CREATE UNIQUE INDEX "BookOut_deceasedId_key" ON "BookOut"("deceasedId");

-- CreateIndex
CREATE UNIQUE INDEX "Undertaker_name_key" ON "Undertaker"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Agent_name_key" ON "Agent"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Client_name_key" ON "Client"("name");

-- CreateIndex
CREATE UNIQUE INDEX "CollectPlace_name_key" ON "CollectPlace"("name");

-- AddForeignKey
ALTER TABLE "NextOfKin" ADD CONSTRAINT "NextOfKin_deceasedId_fkey" FOREIGN KEY ("deceasedId") REFERENCES "Deceased"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookOut" ADD CONSTRAINT "BookOut_deceasedId_fkey" FOREIGN KEY ("deceasedId") REFERENCES "Deceased"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Transfer" ADD CONSTRAINT "Transfer_deceasedId_fkey" FOREIGN KEY ("deceasedId") REFERENCES "Deceased"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BodyMovement" ADD CONSTRAINT "BodyMovement_deceasedId_fkey" FOREIGN KEY ("deceasedId") REFERENCES "Deceased"("id") ON DELETE CASCADE ON UPDATE CASCADE;
