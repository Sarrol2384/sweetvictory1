# Access → Web App Import Plan (Full)

**Source:** `data/legacy/polis/SVF_be.accdb`  
**Date:** 9 July 2026  
**Status:** Full business import — data first, UI modules after  
**Decisions:** Delivery = data first; Scope = all business tables with rows (skip Temp*/junk)

---

## 1. Include / skip inventory

### INCLUDE (business data)

| Access table | Rows | Postgres target |
|--------------|------|-----------------|
| MortuaryRegister | 8280 | `Deceased` (+ BookOut) |
| DeceaseDetails | 8280 | `Deceased` + `NextOfKin` |
| BodyMovement | 155 | `BodyMovement` |
| tblFridgeCheck | 14069 | `FridgeCheck` |
| tblShelf | 180 | `Shelf` |
| Cremations | 1563 | `Cremation` |
| FuneralRegister | 110 | `FuneralArrangement` |
| FunArrItems | 133 | `FuneralItem` |
| DeceasedBarcodes | 4928 | `DeceasedBarcode` |
| Customers | 215 | `Undertaker` + `Customer` |
| CollectPlace | 154 | `CollectPlace` + `CollectPlaceRef` |
| CollectPlaceTypes | 12 | `CollectPlaceType` |
| CollectArea | 140 | `CollectArea` |
| PTYwithBody | 5 | resolve into `Deceased.propertyWithBody` |
| Agents | 6 | `Agent` + `PolisAgent` |
| Cemetery | 2 | `Cemetery` |
| GraveType | 3 | `GraveType` |
| ServiceType | 2 | `ServiceType` |
| CoffinType | 4 | `CoffinType` |
| PolicyHolders | 268 | `PolicyHolder` |
| PHSpouse | 269 | `PolicySpouse` |
| PHBeneficiary | 268 | `PolicyBeneficiary` |
| PHAgents | 268 | `PolicyAgentLink` |
| newDependants | 292 | `PolicyDependant` (flattened) |
| Dependants | 265 | skipped if superseded by newDependants (legacy denorm) |
| Premies | 41 | `Premie` |
| PremieCategory | 7 | `PremieCategory` |
| ClientPolicies | 9 | `ClientPolicy` |
| Invoices | 32 | `Invoice` |
| InvoiceItemService | 32 | `InvoiceLine` |
| ItemService | 55 | `ItemService` |
| Payments | 3 | `Payment` |
| Payment Methods | 7 | `PaymentMethod` |
| PaymentTerms | 4 | `PaymentTerm` |
| Branches | 388 | `Branch` |
| Insurers | 166 | `Insurer` |
| SentTo | 6 | `SentToOption` |
| Over21 | 36 | `Over21Record` |
| Receiving Register | 32 | `ReceivingRange` |
| Building | 6 | `Building` |
| Fuel Suppliers | 26 | `FuelSupplier` |
| BILLS and COINS | 37 | `BillCoinEntry` |
| My Company Information | 1 | `CompanyInfo` |
| tblAuditTrail | 725 | `LegacyAuditEvent` |
| tblSchedule | 91 | `ScheduleEntry` |
| Employees | 7 | `LegacyEmployee` (no bank secrets in UI) |
| tblUsers | 3 | `LegacyUser` (**PWD not imported**) |
| tblAdmin | 19 | `LegacyAdminSetting` |
| tblStatus | 10 | `LegacyStatus` |
| tluAccessLevel | 4 | `AccessLevel` |
| CustomerType | 5 | `CustomerType` |
| Distrikte | 16 | `District` |
| Provinsie | 10 | `Province` |
| Periodes | 360 | `Period` |
| TransactYear | 13 | `TransactYear` |
| MonthList | 12 | `MonthList` |
| Product Category | 26 | `ProductCategory` |
| tblLoginSessions | 1004 | `LegacyLoginSession` |
| tblVisitType | 10 | `VisitType` |
| User Profiles | 5 | `UserProfile` |
| Privileges | 5 | `Privilege` |
| Employee Position | 5 | `EmployeePosition` |
| Employee Privileges | 7 | `EmployeePrivilege` |
| Widgets | 4 | `Widget` |
| Sales Reports | 3 | `SalesReportDef` |
| Orders Status | 6 | `OrderStatus` |
| Order Details Status | 10 | `OrderDetailStatus` |
| Orders Tax Status | 2 | `OrderTaxStatus` |
| Purchase Order Status | 5 | `PurchaseOrderStatus` |
| Shippers | 1 | `Shipper` |
| Suppliers | 5 | `Supplier` |
| Strings | 83 | `UiString` |
| DorpProvinsie | 876 | `TownProvince` |
| Districts | 1077 | `DistrictArea` |
| Suburbs | 22190 | `Suburb` |

### SKIP

| Table | Reason |
|-------|--------|
| Temp* (all) | Empty staging |
| Name AutoCorrect Save Failures | Access junk |
| tblDummyLink, tmpDestFolders | System |
| Car Information, Debtors Aging, DeceasedBCodeList, DeceasedMembers, Fillingup Information, Inventory Transactions, OrderinYear, PrepInvoice, Purchase Order*, RunningBalances, Spouse2Main, YearBody, tblBodyDispatch | Empty / unused |
| Dependants | Superseded by `newDependants` for import |

---

## 2. Mortuary field mapping

(Unchanged from prior plan — see sections below for gender, TagID join, Customers→undertaker.)

| Prisma | Access |
|--------|--------|
| `tagNo` | `TagID` |
| `status` | `Dispatched` False→`IN_FRIDGE` True→`BOOKED_OUT` |
| `paid` | `Paidfor` |
| `gender` | `1`→`MALE` `2`→`FEMALE` else `UNKNOWN` |
| Fridge | `tblFridgeCheck` → `FridgeCheck` |

---

## 3. Wipe + import order

1. Wipe all app tables (child → parent)  
2. Lookups / reference  
3. Customers → Undertakers  
4. Deceased hub + NOK + BookOut + BodyMovement  
5. FridgeCheck, Shelf, Barcodes, Cremations, Funerals  
6. POLIS + billing + remaining  
7. Validation report Access vs Postgres counts  

**Do not** run `db:seed` after wipe.

---

## 4. Scripts

| Script | Purpose |
|--------|---------|
| `npm run db:wipe-test` | Wipe (add `--apply`) |
| `npm run db:import-dry-run` | Counts / FK issues |
| `npm run db:import-apply` | Full import (`--apply`) |

---

## 5. UI after data

1. Fridge check history (first)  
2. Cremations → Funerals → POLIS → Finance  

Keep Sweet Victory branding; expand sidebar sections.
