/**
 * Wipe all application data from PostgreSQL.
 * Does NOT drop schema. Does NOT touch Supabase Auth users.
 *
 * Usage:
 *   npx tsx scripts/wipe-test-data.ts
 *   npx tsx scripts/wipe-test-data.ts --apply
 */

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const apply = process.argv.includes("--apply");

type CountFn = () => Promise<number>;

async function main() {
  const tables: [string, CountFn][] = [
    ["invoiceLine", () => prisma.invoiceLine.count()],
    ["invoice", () => prisma.invoice.count()],
    ["payment", () => prisma.payment.count()],
    ["clientPolicy", () => prisma.clientPolicy.count()],
    ["over21Record", () => prisma.over21Record.count()],
    ["policyDependant", () => prisma.policyDependant.count()],
    ["policyAgentLink", () => prisma.policyAgentLink.count()],
    ["policyBeneficiary", () => prisma.policyBeneficiary.count()],
    ["policySpouse", () => prisma.policySpouse.count()],
    ["policyHolder", () => prisma.policyHolder.count()],
    ["funeralItem", () => prisma.funeralItem.count()],
    ["funeralArrangement", () => prisma.funeralArrangement.count()],
    ["cremation", () => prisma.cremation.count()],
    ["deceasedBarcode", () => prisma.deceasedBarcode.count()],
    ["fridgeCheck", () => prisma.fridgeCheck.count()],
    ["bodyMovement", () => prisma.bodyMovement.count()],
    ["transfer", () => prisma.transfer.count()],
    ["bookOut", () => prisma.bookOut.count()],
    ["nextOfKin", () => prisma.nextOfKin.count()],
    ["deceased", () => prisma.deceased.count()],
    ["shelf", () => prisma.shelf.count()],
    ["itemService", () => prisma.itemService.count()],
    ["premie", () => prisma.premie.count()],
    ["premieCategory", () => prisma.premieCategory.count()],
    ["paymentMethod", () => prisma.paymentMethod.count()],
    ["paymentTerm", () => prisma.paymentTerm.count()],
    ["billCoinEntry", () => prisma.billCoinEntry.count()],
    ["receivingRange", () => prisma.receivingRange.count()],
    ["legacyAuditEvent", () => prisma.legacyAuditEvent.count()],
    ["scheduleEntry", () => prisma.scheduleEntry.count()],
    ["legacyEmployee", () => prisma.legacyEmployee.count()],
    ["legacyUser", () => prisma.legacyUser.count()],
    ["legacyLoginSession", () => prisma.legacyLoginSession.count()],
    ["customer", () => prisma.customer.count()],
    ["collectPlaceRef", () => prisma.collectPlaceRef.count()],
    ["collectPlaceType", () => prisma.collectPlaceType.count()],
    ["collectArea", () => prisma.collectArea.count()],
    ["polisAgent", () => prisma.polisAgent.count()],
    ["branch", () => prisma.branch.count()],
    ["insurer", () => prisma.insurer.count()],
    ["sentToOption", () => prisma.sentToOption.count()],
    ["building", () => prisma.building.count()],
    ["fuelSupplier", () => prisma.fuelSupplier.count()],
    ["companyInfo", () => prisma.companyInfo.count()],
    ["cemetery", () => prisma.cemetery.count()],
    ["graveType", () => prisma.graveType.count()],
    ["serviceType", () => prisma.serviceType.count()],
    ["coffinType", () => prisma.coffinType.count()],
    ["undertaker", () => prisma.undertaker.count()],
    ["agent", () => prisma.agent.count()],
    ["client", () => prisma.client.count()],
    ["collectPlace", () => prisma.collectPlace.count()],
    ["customerType", () => prisma.customerType.count()],
    ["district", () => prisma.district.count()],
    ["province", () => prisma.province.count()],
    ["period", () => prisma.period.count()],
    ["transactYear", () => prisma.transactYear.count()],
    ["monthList", () => prisma.monthList.count()],
    ["productCategory", () => prisma.productCategory.count()],
    ["townProvince", () => prisma.townProvince.count()],
    ["districtArea", () => prisma.districtArea.count()],
    ["suburb", () => prisma.suburb.count()],
    ["uiString", () => prisma.uiString.count()],
    ["shipper", () => prisma.shipper.count()],
    ["supplier", () => prisma.supplier.count()],
    ["orderStatus", () => prisma.orderStatus.count()],
    ["orderDetailStatus", () => prisma.orderDetailStatus.count()],
    ["orderTaxStatus", () => prisma.orderTaxStatus.count()],
    ["purchaseOrderStatus", () => prisma.purchaseOrderStatus.count()],
    ["salesReportDef", () => prisma.salesReportDef.count()],
    ["visitType", () => prisma.visitType.count()],
    ["userProfile", () => prisma.userProfile.count()],
    ["privilege", () => prisma.privilege.count()],
    ["employeePosition", () => prisma.employeePosition.count()],
    ["employeePrivilege", () => prisma.employeePrivilege.count()],
    ["widget", () => prisma.widget.count()],
    ["accessLevel", () => prisma.accessLevel.count()],
    ["legacyStatus", () => prisma.legacyStatus.count()],
    ["legacyAdminSetting", () => prisma.legacyAdminSetting.count()],
  ];

  console.log("Current row counts:");
  for (const [name, fn] of tables) {
    const n = await fn();
    if (n > 0) console.log(`  ${name}: ${n}`);
  }

  if (!apply) {
    console.log("\nDry-run only. Re-run with --apply to delete all rows.");
    return;
  }

  console.log("\nDeleting all application data...");
  // Children first
  await prisma.invoiceLine.deleteMany();
  await prisma.invoice.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.clientPolicy.deleteMany();
  await prisma.over21Record.deleteMany();
  await prisma.policyDependant.deleteMany();
  await prisma.policyAgentLink.deleteMany();
  await prisma.policyBeneficiary.deleteMany();
  await prisma.policySpouse.deleteMany();
  await prisma.policyHolder.deleteMany();
  await prisma.funeralItem.deleteMany();
  await prisma.funeralArrangement.deleteMany();
  await prisma.cremation.deleteMany();
  await prisma.deceasedBarcode.deleteMany();
  await prisma.fridgeCheck.deleteMany();
  await prisma.bodyMovement.deleteMany();
  await prisma.transfer.deleteMany();
  await prisma.bookOut.deleteMany();
  await prisma.nextOfKin.deleteMany();
  await prisma.deceased.deleteMany();
  await prisma.shelf.deleteMany();
  await prisma.itemService.deleteMany();
  await prisma.premie.deleteMany();
  await prisma.premieCategory.deleteMany();
  await prisma.paymentMethod.deleteMany();
  await prisma.paymentTerm.deleteMany();
  await prisma.billCoinEntry.deleteMany();
  await prisma.receivingRange.deleteMany();
  await prisma.legacyAuditEvent.deleteMany();
  await prisma.scheduleEntry.deleteMany();
  await prisma.legacyEmployee.deleteMany();
  await prisma.legacyUser.deleteMany();
  await prisma.legacyLoginSession.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.collectPlaceRef.deleteMany();
  await prisma.collectPlaceType.deleteMany();
  await prisma.collectArea.deleteMany();
  await prisma.polisAgent.deleteMany();
  await prisma.branch.deleteMany();
  await prisma.insurer.deleteMany();
  await prisma.sentToOption.deleteMany();
  await prisma.building.deleteMany();
  await prisma.fuelSupplier.deleteMany();
  await prisma.companyInfo.deleteMany();
  await prisma.cemetery.deleteMany();
  await prisma.graveType.deleteMany();
  await prisma.serviceType.deleteMany();
  await prisma.coffinType.deleteMany();
  await prisma.undertaker.deleteMany();
  await prisma.agent.deleteMany();
  await prisma.client.deleteMany();
  await prisma.collectPlace.deleteMany();
  await prisma.customerType.deleteMany();
  await prisma.district.deleteMany();
  await prisma.province.deleteMany();
  await prisma.period.deleteMany();
  await prisma.transactYear.deleteMany();
  await prisma.monthList.deleteMany();
  await prisma.productCategory.deleteMany();
  await prisma.townProvince.deleteMany();
  await prisma.districtArea.deleteMany();
  await prisma.suburb.deleteMany();
  await prisma.uiString.deleteMany();
  await prisma.shipper.deleteMany();
  await prisma.supplier.deleteMany();
  await prisma.orderStatus.deleteMany();
  await prisma.orderDetailStatus.deleteMany();
  await prisma.orderTaxStatus.deleteMany();
  await prisma.purchaseOrderStatus.deleteMany();
  await prisma.salesReportDef.deleteMany();
  await prisma.visitType.deleteMany();
  await prisma.userProfile.deleteMany();
  await prisma.privilege.deleteMany();
  await prisma.employeePosition.deleteMany();
  await prisma.employeePrivilege.deleteMany();
  await prisma.widget.deleteMany();
  await prisma.accessLevel.deleteMany();
  await prisma.legacyStatus.deleteMany();
  await prisma.legacyAdminSetting.deleteMany();
  console.log("Done. Do NOT run db:seed before Access import.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
