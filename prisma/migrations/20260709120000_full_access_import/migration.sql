-- AlterTable
ALTER TABLE "BodyMovement" ADD COLUMN     "accessId" INTEGER;

-- AlterTable
ALTER TABLE "Undertaker" ADD COLUMN     "accessId" INTEGER,
ADD COLUMN     "shortName" TEXT;

-- CreateTable
CREATE TABLE "FridgeCheck" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "tagNo" INTEGER NOT NULL,
    "deceasedId" INTEGER,
    "dateIn" TIMESTAMP(3),
    "deceasedName" TEXT,
    "undertakerId" INTEGER,
    "undertaker" TEXT,
    "doneOn" TIMESTAMP(3),
    "doneBy" TEXT,
    "doneTime" TEXT,
    "daysIn" INTEGER,
    "cremate" BOOLEAN NOT NULL DEFAULT false,
    "rak" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FridgeCheck_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Shelf" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "stand" TEXT,
    "shelf" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Shelf_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DeceasedBarcode" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER,
    "barcode" TEXT,
    "deceasedCode" TEXT,
    "tagNo" INTEGER,
    "deceasedId" INTEGER,
    "deceasedName" TEXT,
    "collectPlace" TEXT,
    "company" TEXT,
    "bookedIn" BOOLEAN,
    "createdOn" TIMESTAMP(3),
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DeceasedBarcode_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Cremation" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "fullNames" TEXT,
    "idNr" TEXT,
    "tagNo" INTEGER,
    "dateOfCremation" TIMESTAMP(3),
    "dateSent" TIMESTAMP(3),
    "certificateNr" TEXT,
    "ashCollectedOn" TIMESTAMP(3),
    "ashCollectedBy" TEXT,
    "ashReceivedOn" TIMESTAMP(3),
    "notes" TEXT,
    "contactNr" TEXT,
    "coffinType" TEXT,
    "deliveredBy" TEXT,
    "responsibleUt" TEXT,
    "deathCert" BOOLEAN,
    "burialOrder" BOOLEAN,
    "allDocsRcvd" BOOLEAN,
    "deliveredOn" TIMESTAMP(3),
    "tripDate" TIMESTAMP(3),
    "sentTo" TEXT,
    "isSent" BOOLEAN,
    "sunRise" TIMESTAMP(3),
    "sunSet" TIMESTAMP(3),
    "yearId" INTEGER,
    "rawJson" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Cremation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FuneralArrangement" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "tagNo" INTEGER,
    "deceasedId" INTEGER,
    "deceasedName" TEXT,
    "dateOfDeath" TIMESTAMP(3),
    "causeOfDeath" TEXT,
    "responsibleUndertaker" TEXT,
    "bodyPrep" TEXT,
    "homeAddress" TEXT,
    "homeServiceTime" TEXT,
    "serviceType" TEXT,
    "serviceDate" TIMESTAMP(3),
    "cemetery" TEXT,
    "graveType" TEXT,
    "graveDocuments" TEXT,
    "funeralDate" TIMESTAMP(3),
    "allArranged" BOOLEAN,
    "dateIn" TIMESTAMP(3),
    "notes" TEXT,
    "churchAddress" TEXT,
    "serviceAt" TEXT,
    "churchServiceTime" TEXT,
    "yearId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FuneralArrangement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FuneralItem" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "tagNo" INTEGER,
    "deceasedId" INTEGER,
    "itemId" INTEGER,
    "itemService" TEXT,
    "price" DOUBLE PRECISION,
    "serviceDate" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FuneralItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Cemetery" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Cemetery_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GraveType" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "unitPrice" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GraveType_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ServiceType" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ServiceType_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CoffinType" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "unitPrice" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CoffinType_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Customer" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "company" TEXT,
    "lastName" TEXT,
    "firstName" TEXT,
    "email" TEXT,
    "jobTitle" TEXT,
    "businessPhone" TEXT,
    "homePhone" TEXT,
    "mobilePhone" TEXT,
    "faxNumber" TEXT,
    "address" TEXT,
    "city" TEXT,
    "stateProvince" TEXT,
    "postalCode" TEXT,
    "country" TEXT,
    "webPage" TEXT,
    "notes" TEXT,
    "shortName" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Customer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CollectPlaceRef" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "typeId" INTEGER,
    "entryDate" TIMESTAMP(3),

    CONSTRAINT "CollectPlaceRef_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CollectPlaceType" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "entryDate" TIMESTAMP(3),

    CONSTRAINT "CollectPlaceType_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CollectArea" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "districts" TEXT,
    "entryDate" TIMESTAMP(3),

    CONSTRAINT "CollectArea_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PolisAgent" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "area" TEXT,
    "company" TEXT,
    "firstName" TEXT,
    "surname" TEXT,
    "refCode" TEXT,
    "address" TEXT,
    "landLine" TEXT,
    "cellNr" TEXT,
    "email" TEXT,
    "startDate" TIMESTAMP(3),
    "notes" TEXT,

    CONSTRAINT "PolisAgent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Branch" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "name" TEXT,
    "manager" TEXT,
    "address" TEXT,
    "postCode" TEXT,
    "phone" TEXT,
    "cell" TEXT,
    "email" TEXT,
    "notes" TEXT,
    "district" TEXT,
    "province" TEXT,

    CONSTRAINT "Branch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Insurer" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "name" TEXT,
    "insurerNr" TEXT,
    "insurerClass" TEXT,
    "insurerType" TEXT,

    CONSTRAINT "Insurer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SentToOption" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "SentToOption_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Building" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "block" TEXT,

    CONSTRAINT "Building_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FuelSupplier" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "name" TEXT,
    "contactName" TEXT,
    "address" TEXT,
    "city" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "notes" TEXT,
    "stationId" TEXT,

    CONSTRAINT "FuelSupplier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompanyInfo" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "companyName" TEXT,
    "address" TEXT,
    "city" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "vatNr" TEXT,
    "registrationNr" TEXT,
    "bankingDetails" TEXT,
    "rawJson" TEXT,

    CONSTRAINT "CompanyInfo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CustomerType" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "CustomerType_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "District" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "District_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Province" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "Province_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Period" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "rawJson" TEXT,

    CONSTRAINT "Period_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TransactYear" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "rawJson" TEXT,

    CONSTRAINT "TransactYear_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MonthList" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "rawJson" TEXT,

    CONSTRAINT "MonthList_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductCategory" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "name" TEXT,
    "rawJson" TEXT,

    CONSTRAINT "ProductCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TownProvince" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "rawJson" TEXT,

    CONSTRAINT "TownProvince_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DistrictArea" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "rawJson" TEXT,

    CONSTRAINT "DistrictArea_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Suburb" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "name" TEXT,
    "rawJson" TEXT,

    CONSTRAINT "Suburb_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UiString" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "rawJson" TEXT,

    CONSTRAINT "UiString_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Shipper" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "rawJson" TEXT,

    CONSTRAINT "Shipper_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Supplier" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "rawJson" TEXT,

    CONSTRAINT "Supplier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrderStatus" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "rawJson" TEXT,

    CONSTRAINT "OrderStatus_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrderDetailStatus" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "rawJson" TEXT,

    CONSTRAINT "OrderDetailStatus_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrderTaxStatus" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "rawJson" TEXT,

    CONSTRAINT "OrderTaxStatus_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PurchaseOrderStatus" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "rawJson" TEXT,

    CONSTRAINT "PurchaseOrderStatus_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SalesReportDef" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "rawJson" TEXT,

    CONSTRAINT "SalesReportDef_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VisitType" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "rawJson" TEXT,

    CONSTRAINT "VisitType_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserProfile" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "rawJson" TEXT,

    CONSTRAINT "UserProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Privilege" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "rawJson" TEXT,

    CONSTRAINT "Privilege_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EmployeePosition" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "rawJson" TEXT,

    CONSTRAINT "EmployeePosition_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EmployeePrivilege" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "rawJson" TEXT,

    CONSTRAINT "EmployeePrivilege_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Widget" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "rawJson" TEXT,

    CONSTRAINT "Widget_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AccessLevel" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "rawJson" TEXT,

    CONSTRAINT "AccessLevel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LegacyStatus" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "rawJson" TEXT,

    CONSTRAINT "LegacyStatus_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LegacyAdminSetting" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "rawJson" TEXT,

    CONSTRAINT "LegacyAdminSetting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PolicyHolder" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "firstNames" TEXT,
    "surname" TEXT,
    "address" TEXT,
    "idNr" TEXT,
    "dateOfBirth" TIMESTAMP(3),
    "nationality" TEXT,
    "birthCountry" TEXT,
    "resideCountry" TEXT,
    "category" TEXT,
    "occupation" TEXT,
    "email" TEXT,
    "fundSource" TEXT,
    "city" TEXT,
    "postalCode" TEXT,
    "province" TEXT,
    "homeTel" TEXT,
    "workTel" TEXT,
    "cellNr" TEXT,
    "status" TEXT,
    "entryDate" TIMESTAMP(3),
    "coverStart" TIMESTAMP(3),
    "agentPolNr" TEXT,
    "schemeCode" TEXT,
    "notes" TEXT,
    "svfPolNr" TEXT,
    "statusDate" TIMESTAMP(3),
    "branch" TEXT,
    "age" INTEGER,
    "hasSpouse" BOOLEAN,
    "hasDepend" BOOLEAN,
    "agentId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PolicyHolder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PolicySpouse" (
    "id" SERIAL NOT NULL,
    "accessPolId" INTEGER NOT NULL,
    "policyHolderId" INTEGER NOT NULL,
    "firstNames" TEXT,
    "surname" TEXT,
    "idNr" TEXT,
    "dateOfBirth" TIMESTAMP(3),
    "relationship" TEXT,
    "address" TEXT,
    "city" TEXT,
    "postalCode" TEXT,
    "province" TEXT,
    "homeTel" TEXT,
    "workTel" TEXT,
    "cell" TEXT,
    "email" TEXT,
    "age" INTEGER,
    "status" TEXT,
    "notes" TEXT,
    "accessSpouseId" INTEGER,

    CONSTRAINT "PolicySpouse_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PolicyBeneficiary" (
    "id" SERIAL NOT NULL,
    "accessPolId" INTEGER NOT NULL,
    "policyHolderId" INTEGER NOT NULL,
    "surname" TEXT,
    "firstNames" TEXT,
    "address" TEXT,
    "idNr" TEXT,
    "dateOfBirth" TIMESTAMP(3),
    "city" TEXT,
    "postalCode" TEXT,
    "province" TEXT,
    "homeTel" TEXT,
    "cellNr" TEXT,
    "workTel" TEXT,
    "email" TEXT,
    "occupation" TEXT,
    "age" INTEGER,
    "status" TEXT,
    "notes" TEXT,

    CONSTRAINT "PolicyBeneficiary_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PolicyAgentLink" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "accessPolId" INTEGER,
    "policyHolderId" INTEGER,
    "agentId" INTEGER,
    "deceased" BOOLEAN,
    "premPaid" BOOLEAN,
    "lapsed" BOOLEAN,
    "claimSubmitted" BOOLEAN,
    "waitForPayment" BOOLEAN,
    "claimPaid" BOOLEAN,

    CONSTRAINT "PolicyAgentLink_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PolicyDependant" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "slot" INTEGER NOT NULL,
    "policyHolderId" INTEGER NOT NULL,
    "firstName" TEXT,
    "surname" TEXT,
    "idNr" TEXT,
    "status" TEXT,
    "age" INTEGER,
    "student" BOOLEAN,
    "inUse" BOOLEAN,
    "notes" TEXT,

    CONSTRAINT "PolicyDependant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PremieCategory" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "catCode" TEXT,
    "name" TEXT,
    "ageGroup" TEXT,

    CONSTRAINT "PremieCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Premie" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "memberCategory" TEXT,
    "premieCode" TEXT,
    "description" TEXT,
    "coverAmt" DOUBLE PRECISION,
    "premieAmt" DOUBLE PRECISION,
    "riskPremie" DOUBLE PRECISION,
    "ageStart" INTEGER,
    "ageEnd" INTEGER,
    "funeralCover" BOOLEAN,

    CONSTRAINT "Premie_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ClientPolicy" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "premieId" INTEGER,
    "svfPol" TEXT,
    "category" TEXT,
    "customerId" INTEGER,
    "accessPolId" INTEGER,
    "policyHolderId" INTEGER,
    "riskPremie" DOUBLE PRECISION,
    "coverAmt" DOUBLE PRECISION,
    "premie" DOUBLE PRECISION,
    "entryDate" TIMESTAMP(3),
    "funeralCover" BOOLEAN,
    "notes" TEXT,

    CONSTRAINT "ClientPolicy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Over21Record" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "svfPolNr" TEXT,
    "customerId" INTEGER,
    "accessPolId" INTEGER,
    "policyHolderId" INTEGER,
    "mainMember" TEXT,
    "agentPolNr" TEXT,
    "dependant" TEXT,
    "dependantId" TEXT,
    "age" INTEGER,
    "notes" TEXT,

    CONSTRAINT "Over21Record_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ItemService" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "itemCode" TEXT,
    "barCode" TEXT,
    "name" TEXT,
    "description" TEXT,
    "cost" DOUBLE PRECISION,
    "unitQty" DOUBLE PRECISION,
    "categoryId" INTEGER,
    "vatable" BOOLEAN,

    CONSTRAINT "ItemService_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Invoice" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "tagNo" INTEGER,
    "deceasedId" INTEGER,
    "invoiceDate" TIMESTAMP(3),
    "dueDate" TIMESTAMP(3),
    "employeeId" INTEGER,
    "customerId" INTEGER,
    "notes" TEXT,
    "removalBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Invoice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InvoiceLine" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "invoiceId" INTEGER NOT NULL,
    "itemId" INTEGER,
    "quantity" DOUBLE PRECISION,
    "unitPrice" DOUBLE PRECISION,
    "discount" DOUBLE PRECISION,
    "tax" DOUBLE PRECISION,
    "notes" TEXT,
    "trackingNr" TEXT,

    CONSTRAINT "InvoiceLine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaymentMethod" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "name" TEXT,
    "creditCard" BOOLEAN,

    CONSTRAINT "PaymentMethod_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaymentTerm" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "name" TEXT,

    CONSTRAINT "PaymentTerm_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Payment" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "accessPolId" INTEGER,
    "policyHolderId" INTEGER,
    "customerId" INTEGER,
    "amount" DOUBLE PRECISION,
    "discount" DOUBLE PRECISION,
    "paymentDate" TIMESTAMP(3),
    "receiptNr" TEXT,
    "paymentMethodId" INTEGER,
    "premieId" INTEGER,
    "agentId" INTEGER,
    "policyNo" TEXT,
    "notes" TEXT,
    "rawJson" TEXT,

    CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BillCoinEntry" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "rawJson" TEXT,

    CONSTRAINT "BillCoinEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReceivingRange" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "rangeStart" INTEGER,
    "rangeEnd" INTEGER,
    "yearId" INTEGER,
    "printed" BOOLEAN,
    "printedOn" TIMESTAMP(3),
    "createdOn" TIMESTAMP(3),

    CONSTRAINT "ReceivingRange_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LegacyAuditEvent" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "tableName" TEXT,
    "fieldName" TEXT,
    "recordId" TEXT,
    "oldValue" TEXT,
    "newValue" TEXT,
    "changeDate" TIMESTAMP(3),
    "changeBy" TEXT,

    CONSTRAINT "LegacyAuditEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScheduleEntry" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "schedType" TEXT,
    "nokName" TEXT,
    "bookingDate" TIMESTAMP(3),
    "bookingTime" TEXT,
    "typeId" INTEGER,
    "deceasedName" TEXT,
    "undertaker" TEXT,
    "status" TEXT,
    "notes" TEXT,

    CONSTRAINT "ScheduleEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LegacyEmployee" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "firstName" TEXT,
    "lastName" TEXT,
    "address" TEXT,
    "city" TEXT,
    "phone" TEXT,
    "cell" TEXT,
    "email" TEXT,
    "jobTitle" TEXT,
    "idNumber" TEXT,
    "startDate" TIMESTAMP(3),
    "shortName" TEXT,
    "status" TEXT,
    "department" TEXT,

    CONSTRAINT "LegacyEmployee_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LegacyUser" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER,
    "userName" TEXT NOT NULL,
    "active" BOOLEAN,
    "accessLevel" TEXT,
    "employeeId" INTEGER,

    CONSTRAINT "LegacyUser_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LegacyLoginSession" (
    "id" SERIAL NOT NULL,
    "accessId" INTEGER NOT NULL,
    "rawJson" TEXT,

    CONSTRAINT "LegacyLoginSession_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "FridgeCheck_accessId_key" ON "FridgeCheck"("accessId");

-- CreateIndex
CREATE INDEX "FridgeCheck_tagNo_idx" ON "FridgeCheck"("tagNo");

-- CreateIndex
CREATE INDEX "FridgeCheck_doneOn_idx" ON "FridgeCheck"("doneOn");

-- CreateIndex
CREATE UNIQUE INDEX "Shelf_accessId_key" ON "Shelf"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "DeceasedBarcode_accessId_key" ON "DeceasedBarcode"("accessId");

-- CreateIndex
CREATE INDEX "DeceasedBarcode_tagNo_idx" ON "DeceasedBarcode"("tagNo");

-- CreateIndex
CREATE UNIQUE INDEX "Cremation_accessId_key" ON "Cremation"("accessId");

-- CreateIndex
CREATE INDEX "Cremation_tagNo_idx" ON "Cremation"("tagNo");

-- CreateIndex
CREATE UNIQUE INDEX "FuneralArrangement_accessId_key" ON "FuneralArrangement"("accessId");

-- CreateIndex
CREATE INDEX "FuneralArrangement_tagNo_idx" ON "FuneralArrangement"("tagNo");

-- CreateIndex
CREATE UNIQUE INDEX "FuneralItem_accessId_key" ON "FuneralItem"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "Cemetery_accessId_key" ON "Cemetery"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "GraveType_accessId_key" ON "GraveType"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "ServiceType_accessId_key" ON "ServiceType"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "CoffinType_accessId_key" ON "CoffinType"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "Customer_accessId_key" ON "Customer"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "CollectPlaceRef_accessId_key" ON "CollectPlaceRef"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "CollectPlaceType_accessId_key" ON "CollectPlaceType"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "CollectArea_accessId_key" ON "CollectArea"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "PolisAgent_accessId_key" ON "PolisAgent"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "Branch_accessId_key" ON "Branch"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "Insurer_accessId_key" ON "Insurer"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "SentToOption_accessId_key" ON "SentToOption"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "Building_accessId_key" ON "Building"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "FuelSupplier_accessId_key" ON "FuelSupplier"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "CompanyInfo_accessId_key" ON "CompanyInfo"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "CustomerType_accessId_key" ON "CustomerType"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "District_accessId_key" ON "District"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "Province_accessId_key" ON "Province"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "Period_accessId_key" ON "Period"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "TransactYear_accessId_key" ON "TransactYear"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "MonthList_accessId_key" ON "MonthList"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "ProductCategory_accessId_key" ON "ProductCategory"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "TownProvince_accessId_key" ON "TownProvince"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "DistrictArea_accessId_key" ON "DistrictArea"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "Suburb_accessId_key" ON "Suburb"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "UiString_accessId_key" ON "UiString"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "Shipper_accessId_key" ON "Shipper"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "Supplier_accessId_key" ON "Supplier"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "OrderStatus_accessId_key" ON "OrderStatus"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "OrderDetailStatus_accessId_key" ON "OrderDetailStatus"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "OrderTaxStatus_accessId_key" ON "OrderTaxStatus"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "PurchaseOrderStatus_accessId_key" ON "PurchaseOrderStatus"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "SalesReportDef_accessId_key" ON "SalesReportDef"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "VisitType_accessId_key" ON "VisitType"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "UserProfile_accessId_key" ON "UserProfile"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "Privilege_accessId_key" ON "Privilege"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "EmployeePosition_accessId_key" ON "EmployeePosition"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "EmployeePrivilege_accessId_key" ON "EmployeePrivilege"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "Widget_accessId_key" ON "Widget"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "AccessLevel_accessId_key" ON "AccessLevel"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "LegacyStatus_accessId_key" ON "LegacyStatus"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "LegacyAdminSetting_accessId_key" ON "LegacyAdminSetting"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "PolicyHolder_accessId_key" ON "PolicyHolder"("accessId");

-- CreateIndex
CREATE INDEX "PolicySpouse_accessPolId_idx" ON "PolicySpouse"("accessPolId");

-- CreateIndex
CREATE INDEX "PolicyBeneficiary_accessPolId_idx" ON "PolicyBeneficiary"("accessPolId");

-- CreateIndex
CREATE UNIQUE INDEX "PolicyAgentLink_accessId_key" ON "PolicyAgentLink"("accessId");

-- CreateIndex
CREATE INDEX "PolicyDependant_policyHolderId_idx" ON "PolicyDependant"("policyHolderId");

-- CreateIndex
CREATE UNIQUE INDEX "PolicyDependant_accessId_slot_key" ON "PolicyDependant"("accessId", "slot");

-- CreateIndex
CREATE UNIQUE INDEX "PremieCategory_accessId_key" ON "PremieCategory"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "Premie_accessId_key" ON "Premie"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "ClientPolicy_accessId_key" ON "ClientPolicy"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "Over21Record_accessId_key" ON "Over21Record"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "ItemService_accessId_key" ON "ItemService"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "Invoice_accessId_key" ON "Invoice"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "InvoiceLine_accessId_key" ON "InvoiceLine"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentMethod_accessId_key" ON "PaymentMethod"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentTerm_accessId_key" ON "PaymentTerm"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_accessId_key" ON "Payment"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "BillCoinEntry_accessId_key" ON "BillCoinEntry"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "ReceivingRange_accessId_key" ON "ReceivingRange"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "LegacyAuditEvent_accessId_key" ON "LegacyAuditEvent"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "ScheduleEntry_accessId_key" ON "ScheduleEntry"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "LegacyEmployee_accessId_key" ON "LegacyEmployee"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "LegacyUser_accessId_key" ON "LegacyUser"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "LegacyUser_userName_key" ON "LegacyUser"("userName");

-- CreateIndex
CREATE UNIQUE INDEX "LegacyLoginSession_accessId_key" ON "LegacyLoginSession"("accessId");

-- CreateIndex
CREATE UNIQUE INDEX "Undertaker_accessId_key" ON "Undertaker"("accessId");

-- AddForeignKey
ALTER TABLE "FridgeCheck" ADD CONSTRAINT "FridgeCheck_deceasedId_fkey" FOREIGN KEY ("deceasedId") REFERENCES "Deceased"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeceasedBarcode" ADD CONSTRAINT "DeceasedBarcode_deceasedId_fkey" FOREIGN KEY ("deceasedId") REFERENCES "Deceased"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FuneralArrangement" ADD CONSTRAINT "FuneralArrangement_deceasedId_fkey" FOREIGN KEY ("deceasedId") REFERENCES "Deceased"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FuneralItem" ADD CONSTRAINT "FuneralItem_deceasedId_fkey" FOREIGN KEY ("deceasedId") REFERENCES "Deceased"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PolicySpouse" ADD CONSTRAINT "PolicySpouse_policyHolderId_fkey" FOREIGN KEY ("policyHolderId") REFERENCES "PolicyHolder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PolicyBeneficiary" ADD CONSTRAINT "PolicyBeneficiary_policyHolderId_fkey" FOREIGN KEY ("policyHolderId") REFERENCES "PolicyHolder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PolicyAgentLink" ADD CONSTRAINT "PolicyAgentLink_policyHolderId_fkey" FOREIGN KEY ("policyHolderId") REFERENCES "PolicyHolder"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PolicyDependant" ADD CONSTRAINT "PolicyDependant_policyHolderId_fkey" FOREIGN KEY ("policyHolderId") REFERENCES "PolicyHolder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClientPolicy" ADD CONSTRAINT "ClientPolicy_policyHolderId_fkey" FOREIGN KEY ("policyHolderId") REFERENCES "PolicyHolder"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Over21Record" ADD CONSTRAINT "Over21Record_policyHolderId_fkey" FOREIGN KEY ("policyHolderId") REFERENCES "PolicyHolder"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_deceasedId_fkey" FOREIGN KEY ("deceasedId") REFERENCES "Deceased"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InvoiceLine" ADD CONSTRAINT "InvoiceLine_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "Invoice"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_policyHolderId_fkey" FOREIGN KEY ("policyHolderId") REFERENCES "PolicyHolder"("id") ON DELETE SET NULL ON UPDATE CASCADE;
