# POLIS Screen Flow (from walkthrough video)

**Source video:** `09.07.2026_14.56.29_REC.mp4` (~5 min 15 sec)  
**Captured:** 9 July 2026  
**Frames:** `data/legacy/screens/polis/frames/` (every ~4 seconds)  
**App:** Sweet Victory Funerals Policy Administration — POLIS v4.8  
**User in recording:** PetersenVC  

---

## 1. Chronological walkthrough

| Approx time | Screen | What happened |
|-------------|--------|----------------|
| 0:00 | **Home Screen** | Main hub — all module buttons |
| ~0:20 | **Agents and Policy Holders** | Opened via *Agents, Members, Policies* — agent dropdown empty, Total Members = 0 |
| ~0:40 | **Add Fees** (popup) | Fee/premie selection + months/invoice grid over Agents screen |
| ~1:00 | **Agents and Policy Holders** | Report buttons; cursor on *View/Print Policies for Agent* |
| ~1:20 | **Annual Members Payments** (print preview) | Report with Insured / Policy # / Premie / Jan–Dec columns |
| ~1:40 | **Agents and Policy Holders** | Alert: **"Select an Agent first!"** (report clicked with no agent) |
| ~2:00 | **Agents and Policy Holders** | Agent **Elize Joshua** selected — **176 members** in grid |
| ~2:40 | **Temporary Application** | *Application for Membership* — blank/new; tabs: Main Member, Spouse, Children, Beneficiary, Policy Info |
| ~3:20 | **Learner Phone List** / Main Members Phone List | A–Z filter; Pol# links; address; Print / Close |
| ~4:00 | **Application for Membership** | Existing member **Willem Verrooi** (Policy SCATA531, Agent Denise Kotze, Age 42) — full detail form |
| ~4:40 | **Home Screen** + **User Administration** | Popup: Add New User / Manage Users / Change Password / Quit |
| ~5:00 | **Category and Premiums** | Category “Single Person…”, age 18–64; codes SCATA-05…30 with Cover / Risk / Premie amounts |

---

## 2. Navigation graph

```mermaid
flowchart TD
  Home[Home Screen]

  Home --> AgentsHub[Agents and Policy Holders]
  Home --> NewApp[Start New Application / Temporary Application]
  Home --> TempList[Temporary Applications List]
  Home --> Receipt[Create New Receipt]
  Home --> PolPrem[Policies and Premiums / Category and Premiums]
  Home --> ListAgents[List Agents]
  Home --> ListClients[List Clients Companies]
  Home --> Reports[Navigate Reports]
  Home --> PhoneList[Main Members Phone List]
  Home --> SearchMember[Search For Main Member]
  Home --> UserAdmin[User Administration]

  AgentsHub -->|"select agent first"| MemberGrid[Policy holders grid]
  MemberGrid --> MemberPayments[Members Payments]
  MemberGrid --> Receipts[Add Change Receipts]
  MemberGrid --> InvoiceList[Create Invoice List]
  MemberGrid --> AddInvoices[Add Invoices]
  MemberGrid --> AddFees[Add Fees popup]
  MemberGrid --> PrintMembers[Print Members List]
  MemberGrid --> PrintPolicies[View Print Policies for Agent]
  MemberGrid --> PremieReg[Print Blank Premie Register]
  MemberGrid --> ClientPremPay[View Client Premium Payments]
  MemberGrid --> PrintApp[Print Application]
  MemberGrid --> AnnualPay[Annual Members Payments report]
  MemberGrid --> PaidSummary[Policy Paid Summary]
  MemberGrid --> Over21[Dependants Over 21]
  MemberGrid --> NewApp

  NewApp --> AppTabs[Membership Application tabs]
  AppTabs --> MainMember[Main Member Details]
  AppTabs --> Spouse[Spouse Details]
  AppTabs --> Dependants[Children Dependants]
  AppTabs --> Beneficiary[Beneficiary]
  AppTabs --> PolicyInfo[Policy Info]
  AppTabs --> Approve[Approve Application]

  PhoneList -->|"click Pol#"| AppDetail[Application for Membership detail]
  SearchMember --> AppDetail

  UserAdmin --> AddUser[Add New User]
  UserAdmin --> ManageUsers[Manage Users]
  UserAdmin --> ChangePwd[Change Password]

  PolPrem --> PremieCats[Category and policy premie tiers]
```

**Critical rule seen in video:** Most agent reports/actions require an agent selected in *List of Policy Holders for* — otherwise Access shows **Select an Agent first!**

---

## 3. Daily vs admin (from this recording)

| Daily / core | Admin / setup | Reports |
|--------------|---------------|---------|
| Home → Agents/Members/Policies | User Administration | Annual Members Payments |
| Select agent → browse members | Category and Premiums | Policies for Agent |
| Start / Temporary Application | List Agents / Clients | Premie register, paid summary |
| Membership Application (tabs) | | Dependants Over 21 |
| Phone list / Search member | | |
| Add Fees / Invoices / Receipts | | |

---

## 4. Key forms & fields to rebuild

### Home Screen
Buttons listed in §2 (left + right columns), Current User, Exit POLIS, Refresh All, View All Reports.

### Agents and Policy Holders
- Agent dropdown → Total Members count  
- Grid: SVF Pol#, Insured, Agent Pol#, ID #, Entry Date, Cover Start, Decease, PremPd, Lapsed, SPSisMain  
- Hub buttons: Members and Policies, Member's Payments, Add/Change Receipts, Create Invoice List, Add Invoices, Start New Application + print/view reports  

### Temporary / Application for Membership
- Agent, Branch, Policy No, Age, Approve Application / Mark as Approved  
- Tabs: Main Member | Spouse | Children/Dependants | Beneficiary | Policy Info  
- Main member: names, ID, DOB, status, nationality/countries, address (city/town, post code, district, province), contacts, occupation, source of funds  

### Add Fees
- Select policy/premie; Amount; months; Invoice #; Year; Add Selected Fees  

### Category and Premiums
- Category + Age Group  
- Rows: Code, Description, Cover Amt, Risk Premie, Premie Amt  

### Phone list
- Pol# (link), Main Member, Surname, Cell, Phone (H), Address, City  
- A–Z + All filter, Print, Close  

### User Administration
- Add New User, Manage Users, Change Password  

---

## 5. Web app build order (POLIS modules)

Data for most of this is **already imported** (`PolicyHolder`, `Premie`, `PremieCategory`, payments, etc.).

| Priority | Web module | Maps to Access |
|----------|------------|----------------|
| 1 | **Policies hub** — pick agent → member grid | Agents and Policy Holders |
| 2 | **Member / application detail** (tabs) | Application for Membership |
| 3 | **New / temporary application** + approve | Temporary Application |
| 4 | **Search member** + **phone list** | Search / Main Members Phone List |
| 5 | **Payments / receipts / add fees** | Member's Payments, Receipts, Add Fees |
| 6 | **Invoices** | Create Invoice List, Add Invoices |
| 7 | **Category & premiums** admin | Category and Premiums |
| 8 | **Reports** (annual payments, etc.) | Print/View reports |
| 9 | **User admin** (via Supabase Auth, not Access PWD) | User Administration |

Mortuary web app remains separate sidebar section; POLIS becomes **Policies** section.

---

## 6. Gaps / not clearly shown in this video

- Full **Member's Payments** screen layout (button exists; not fully walked)  
- **Create New Receipt** from Home (not opened)  
- **List Agents** / **List Clients** detail screens  
- **Navigate Reports** menu contents  
- Spouse / Dependants / Beneficiary tab field layouts (tabs visible, not filled in recording)  

If needed, a second short recording of those three paths would close the gaps.

---

## 7. Assets

| Path | Contents |
|------|----------|
| `data/legacy/screens/polis/walkthrough.mp4` | Copy of recording |
| `data/legacy/screens/polis/frames/frame_*.jpg` | 79 frames @ ~4s |

*Generated from walkthrough analysis — 9 July 2026*
