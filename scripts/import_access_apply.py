"""
Full Access → Postgres import for Sweet Victory.

Reads ACCESS_DB_PATH / ACCESS_DB_PASSWORD / DIRECT_URL from .env.

Usage:
  py -3 scripts/import_access_apply.py           # dry-run summary
  py -3 scripts/import_access_apply.py --apply   # write to Postgres
"""

from __future__ import annotations

import json
import re
import sys
from datetime import date, datetime
from pathlib import Path
from typing import Any

import pyodbc
import psycopg2
import psycopg2.extras

ROOT = Path(__file__).resolve().parents[1]
ENV_PATH = ROOT / ".env"
APPLY = "--apply" in sys.argv


def load_env(path: Path) -> dict[str, str]:
    env: dict[str, str] = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, _, v = line.partition("=")
        env[k.strip()] = v.strip().strip('"').strip("'")
    return env


def strip_html(value: Any) -> str | None:
    if value is None:
        return None
    text = re.sub(r"<[^>]+>", " ", str(value))
    text = re.sub(r"\s+", " ", text).strip()
    return text or None


def as_str(value: Any, max_len: int | None = None) -> str | None:
    if value is None:
        return None
    s = str(value).strip()
    if not s:
        return None
    if max_len and len(s) > max_len:
        return s[:max_len]
    return s


def as_bool(value: Any) -> bool:
    if value is None:
        return False
    if isinstance(value, bool):
        return value
    if isinstance(value, (int, float)):
        return bool(value)
    return str(value).strip().lower() in {"1", "true", "yes", "y"}


def as_int(value: Any) -> int | None:
    if value is None or value == "":
        return None
    try:
        return int(value)
    except (TypeError, ValueError):
        return None


def as_float(value: Any) -> float | None:
    if value is None or value == "":
        return None
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def as_dt(value: Any) -> datetime | None:
    if value is None:
        return None
    if isinstance(value, datetime):
        if value.year < 1901:
            return None
        return value
    if isinstance(value, date):
        if value.year < 1901:
            return None
        return datetime(value.year, value.month, value.day)
    return None


def gender_label(code: Any) -> str:
    if code == 1:
        return "MALE"
    if code == 2:
        return "FEMALE"
    return "UNKNOWN"


def row_dict(cursor, row) -> dict[str, Any]:
    cols = [d[0] for d in cursor.description]
    return {cols[i]: row[i] for i in range(len(cols))}


def fetch_all(cur, sql: str) -> list[dict[str, Any]]:
    cur.execute(sql)
    return [row_dict(cur, r) for r in cur.fetchall()]


def connect_access(env: dict[str, str]):
    path = env["ACCESS_DB_PATH"]
    password = env.get("ACCESS_DB_PASSWORD", "")
    cs = f"DRIVER={{Microsoft Access Driver (*.mdb, *.accdb)}};DBQ={path};"
    if password:
        cs += f"PWD={password};"
    return pyodbc.connect(cs)


def connect_pg(env: dict[str, str]):
    url = env.get("DIRECT_URL") or env["DATABASE_URL"]
    conn = psycopg2.connect(url)
    with conn.cursor() as cur:
        cur.execute("SET statement_timeout = 0")
        cur.execute("SET lock_timeout = 0")
    conn.commit()
    return conn


def exec_many(pg, sql: str, rows: list[tuple], page: int = 100):
    if not rows:
        return 0
    with pg.cursor() as cur:
        for i in range(0, len(rows), page):
            chunk = rows[i : i + page]
            psycopg2.extras.execute_batch(cur, sql, chunk, page_size=page)
            pg.commit()
            if i and i % 1000 == 0:
                print(f"    ... {i}/{len(rows)}", flush=True)
    return len(rows)


def import_raw_json_table(
    access,
    pg,
    access_table: str,
    pg_table: str,
    id_col: str | None = None,
    limit: int | None = None,
):
    """Generic dump: accessId + rawJson for reference tables."""
    ac = access.cursor()
    try:
        sql = f"SELECT * FROM [{access_table}]"
        if limit:
            sql = f"SELECT TOP {limit} * FROM [{access_table}]"
        rows = fetch_all(ac, sql)
    except Exception as exc:
        print(f"  skip {access_table}: {exc}", flush=True)
        return 0
    if not rows:
        return 0
    # For very large geo tables, still import but log progress
    print(f"  loading {access_table} ({len(rows)} rows)...", flush=True)
    payload = []
    for i, r in enumerate(rows, start=1):
        aid = None
        if id_col and id_col in r and r[id_col] is not None:
            aid = as_int(r[id_col])
        if aid is None:
            aid = i
        clean = {}
        for k, v in r.items():
            if isinstance(v, (datetime, date)):
                clean[k] = v.isoformat()
            else:
                try:
                    json.dumps(v)
                    clean[k] = v
                except TypeError:
                    clean[k] = str(v)
        payload.append((aid, json.dumps(clean, ensure_ascii=False)))
    if not APPLY:
        print(f"  {access_table} -> {pg_table}: {len(payload)} (dry-run)", flush=True)
        return len(payload)
    sql = f'INSERT INTO "{pg_table}" ("accessId", "rawJson") VALUES (%s, %s) ON CONFLICT ("accessId") DO NOTHING'
    n = exec_many(pg, sql, payload, page=500)
    print(f"  {access_table} -> {pg_table}: {n}", flush=True)
    return n


def main() -> int:
    env = load_env(ENV_PATH)
    print("=" * 60)
    print(f"ACCESS FULL IMPORT ({'APPLY' if APPLY else 'DRY-RUN'})")
    print(f"Source: {env.get('ACCESS_DB_PATH')}")
    print("=" * 60)

    access = connect_access(env)
    ac = access.cursor()
    pg = connect_pg(env) if APPLY else None
    if APPLY:
        pg.autocommit = False
        print("Connected to Postgres (statement_timeout=0)", flush=True)

    report: dict[str, int] = {}

    # --- Lookups ---
    customers = {r["ID"]: r for r in fetch_all(ac, "SELECT * FROM Customers")}
    places = {r["PlaceID"]: r for r in fetch_all(ac, "SELECT * FROM CollectPlace")}
    ptys = {r["PtyID"]: r for r in fetch_all(ac, "SELECT * FROM [PTYwithBody]")}

    undertaker_rows = []
    for cid, c in customers.items():
        name = as_str(c.get("Company")) or f"Customer #{cid}"
        undertaker_rows.append((cid, name, as_str(c.get("ShortName"))))

    collect_place_names = sorted(
        {as_str(p.get("CollectPlace")) for p in places.values() if as_str(p.get("CollectPlace"))}
    )

    agents_text: set[str] = set()
    for r in fetch_all(ac, "SELECT Agent FROM DeceaseDetails WHERE Agent IS NOT NULL"):
        a = as_str(r.get("Agent"))
        if a:
            agents_text.add(a)

    if APPLY:
        with pg.cursor() as cur:
            cur.execute('SELECT COUNT(*) FROM "Undertaker"')
            ut_n = cur.fetchone()[0]
        if ut_n < 50:
            exec_many(
                pg,
                'INSERT INTO "Undertaker" ("accessId", "name", "shortName") VALUES (%s,%s,%s) ON CONFLICT ("name") DO UPDATE SET "accessId"=EXCLUDED."accessId", "shortName"=EXCLUDED."shortName"',
                undertaker_rows,
            )
            exec_many(
                pg,
                'INSERT INTO "CollectPlace" ("name") VALUES (%s) ON CONFLICT ("name") DO NOTHING',
                [(n,) for n in collect_place_names],
            )
            exec_many(
                pg,
                'INSERT INTO "Agent" ("name") VALUES (%s) ON CONFLICT ("name") DO NOTHING',
                [(n,) for n in sorted(agents_text)],
            )
            exec_many(
                pg,
                'INSERT INTO "Client" ("name") VALUES (%s) ON CONFLICT ("name") DO NOTHING',
                [(as_str(c.get("Company")) or f"Customer #{cid}",) for cid, c in customers.items() if as_str(c.get("Company"))],
            )
        else:
            print(f"  lookups already present (undertakers={ut_n})", flush=True)
    report["Undertaker"] = len(undertaker_rows)
    report["CollectPlace"] = len(collect_place_names)
    report["Agent"] = len(agents_text)
    print(f"Lookups: undertakers={len(undertaker_rows)} places={len(collect_place_names)} agents={len(agents_text)}")

    # Customers full
    cust_payload = []
    for cid, c in customers.items():
        cust_payload.append(
            (
                cid,
                as_str(c.get("Company")),
                as_str(c.get("LastName")),
                as_str(c.get("FirstName")),
                as_str(c.get("E-mail Address")),
                as_str(c.get("Job Title")),
                as_str(c.get("Business Phone")),
                as_str(c.get("Home Phone")),
                as_str(c.get("Mobile Phone")),
                as_str(c.get("Fax Number")),
                as_str(c.get("Address")),
                as_str(c.get("City")),
                as_str(c.get("State/Province")),
                as_str(c.get("ZIP/Postal Code")),
                as_str(c.get("Country/Region")),
                as_str(c.get("Web Page")),
                as_str(c.get("Notes")),
                as_str(c.get("ShortName")),
            )
        )
    if APPLY:
        exec_many(
            pg,
            '''INSERT INTO "Customer" ("accessId","company","lastName","firstName","email","jobTitle","businessPhone","homePhone","mobilePhone","faxNumber","address","city","stateProvince","postalCode","country","webPage","notes","shortName")
               VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s) ON CONFLICT ("accessId") DO NOTHING''',
            cust_payload,
        )
    report["Customer"] = len(cust_payload)

    # Collect place refs / types / areas
    place_ref = [
        (r["PlaceID"], as_str(r.get("CollectPlace")) or f"Place {r['PlaceID']}", as_int(r.get("CollectPlaceType")), as_dt(r.get("EntryDate")))
        for r in places.values()
    ]
    place_types = fetch_all(ac, "SELECT * FROM CollectPlaceTypes")
    areas = fetch_all(ac, "SELECT * FROM CollectArea")
    if APPLY:
        exec_many(
            pg,
            'INSERT INTO "CollectPlaceRef" ("accessId","name","typeId","entryDate") VALUES (%s,%s,%s,%s) ON CONFLICT ("accessId") DO NOTHING',
            place_ref,
        )
        exec_many(
            pg,
            'INSERT INTO "CollectPlaceType" ("accessId","name","entryDate") VALUES (%s,%s,%s) ON CONFLICT ("accessId") DO NOTHING',
            [(r["ColPlaceTypeID"], as_str(r.get("CollectPlaceType")) or str(r["ColPlaceTypeID"]), as_dt(r.get("EntryDate"))) for r in place_types],
        )
        exec_many(
            pg,
            'INSERT INTO "CollectArea" ("accessId","name","districts","entryDate") VALUES (%s,%s,%s,%s) ON CONFLICT ("accessId") DO NOTHING',
            [(r["AreaID"], as_str(r.get("CollectArea")) or str(r["AreaID"]), as_str(r.get("Districts")), as_dt(r.get("EntryDate"))) for r in areas],
        )
    report["CollectPlaceRef"] = len(place_ref)

    # Funeral lookups
    for table, model, idc, namec, extra in [
        ("Cemetery", "Cemetery", "CemetryID", "Cemetery", None),
        ("GraveType", "GraveType", "GravTypID", "GraveType", "UnitPrice"),
        ("ServiceType", "ServiceType", "ServTypID", "ServiceType", None),
        ("CoffinType", "CoffinType", "CofTypID", "CoffinType", "UnitPrice"),
    ]:
        rows = fetch_all(ac, f"SELECT * FROM [{table}]")
        if APPLY:
            if extra:
                exec_many(
                    pg,
                    f'INSERT INTO "{model}" ("accessId","name","unitPrice") VALUES (%s,%s,%s) ON CONFLICT ("accessId") DO NOTHING',
                    [(r[idc], as_str(r.get(namec)) or str(r[idc]), as_float(r.get(extra))) for r in rows],
                )
            else:
                exec_many(
                    pg,
                    f'INSERT INTO "{model}" ("accessId","name") VALUES (%s,%s) ON CONFLICT ("accessId") DO NOTHING',
                    [(r[idc], as_str(r.get(namec)) or str(r[idc])) for r in rows],
                )
        report[model] = len(rows)

    # Polis agents
    pagents = fetch_all(ac, "SELECT * FROM Agents")
    if APPLY:
        exec_many(
            pg,
            '''INSERT INTO "PolisAgent" ("accessId","area","company","firstName","surname","refCode","address","landLine","cellNr","email","startDate","notes")
               VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s) ON CONFLICT ("accessId") DO NOTHING''',
            [
                (
                    r["AgentID"],
                    as_str(r.get("Area")),
                    as_str(r.get("Company")),
                    as_str(r.get("FirstName")),
                    as_str(r.get("SurName")),
                    as_str(r.get("RefCode")),
                    as_str(r.get("AgentAddress")),
                    as_str(r.get("LandLine")),
                    as_str(r.get("CellNr")),
                    as_str(r.get("EmailName")),
                    as_dt(r.get("StartDate")),
                    as_str(r.get("Notes")),
                )
                for r in pagents
            ],
        )
    report["PolisAgent"] = len(pagents)

    # Branches, insurers, sentto, building, fuel, company
    branches = fetch_all(ac, "SELECT * FROM Branches")
    if APPLY:
        exec_many(
            pg,
            '''INSERT INTO "Branch" ("accessId","name","manager","address","postCode","phone","cell","email","notes","district","province")
               VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s) ON CONFLICT ("accessId") DO NOTHING''',
            [
                (
                    r["BranchID"],
                    as_str(r.get("Branch")),
                    as_str(r.get("BranchMngr")),
                    as_str(r.get("BranchAddress")),
                    as_str(r.get("PostCode")),
                    as_str(r.get("PhoneNumber")),
                    as_str(r.get("CellNumber")),
                    as_str(r.get("BranchEmail")),
                    as_str(r.get("Notes")),
                    as_str(r.get("Distrik")),
                    as_str(r.get("Province")),
                )
                for r in branches
            ],
        )
    report["Branch"] = len(branches)

    insurers = fetch_all(ac, "SELECT * FROM Insurers")
    if APPLY:
        exec_many(
            pg,
            'INSERT INTO "Insurer" ("accessId","name","insurerNr","insurerClass","insurerType") VALUES (%s,%s,%s,%s,%s) ON CONFLICT ("accessId") DO NOTHING',
            [(r["InsureID"], as_str(r.get("Insurer")), as_str(r.get("InsurerNr")), as_str(r.get("InsurerClass")), as_str(r.get("InsurerType"))) for r in insurers],
        )
    report["Insurer"] = len(insurers)

    sentto = fetch_all(ac, "SELECT * FROM SentTo")
    if APPLY:
        exec_many(
            pg,
            'INSERT INTO "SentToOption" ("accessId","name") VALUES (%s,%s) ON CONFLICT ("accessId") DO NOTHING',
            [(r["OptID"], as_str(r.get("SentTo")) or str(r["OptID"])) for r in sentto],
        )

    buildings = fetch_all(ac, "SELECT * FROM Building")
    if APPLY:
        exec_many(
            pg,
            'INSERT INTO "Building" ("accessId","block") VALUES (%s,%s) ON CONFLICT ("accessId") DO NOTHING',
            [(r["BuildingID"], as_str(r.get("Block"))) for r in buildings],
        )

    fuels = fetch_all(ac, 'SELECT * FROM [Fuel Suppliers]')
    if APPLY:
        exec_many(
            pg,
            '''INSERT INTO "FuelSupplier" ("accessId","name","contactName","address","city","phone","email","notes","stationId")
               VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s) ON CONFLICT ("accessId") DO NOTHING''',
            [
                (
                    r["SupplierID"],
                    as_str(r.get("SupplierName")),
                    as_str(r.get("ContactName")),
                    as_str(r.get("Address")),
                    as_str(r.get("City")),
                    as_str(r.get("PhoneNumber")),
                    as_str(r.get("EmailAddress")),
                    as_str(r.get("Notes")),
                    as_str(r.get("StationId")),
                )
                for r in fuels
            ],
        )

    company = fetch_all(ac, "SELECT * FROM [My Company Information]")
    if APPLY and company:
        c = company[0]
        exec_many(
            pg,
            '''INSERT INTO "CompanyInfo" ("accessId","companyName","address","city","phone","email","vatNr","registrationNr","bankingDetails","rawJson")
               VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s) ON CONFLICT ("accessId") DO NOTHING''',
            [
                (
                    as_int(c.get("SetupID")) or 1,
                    as_str(c.get("CompanyName")),
                    as_str(c.get("Address")),
                    as_str(c.get("City")),
                    as_str(c.get("PhoneNumber")),
                    as_str(c.get("EmailName")),
                    as_str(c.get("VATnr")),
                    as_str(c.get("RegsitrationNr")),
                    as_str(c.get("BankingDetails")),
                    json.dumps({k: (v.isoformat() if isinstance(v, (datetime, date)) else v) for k, v in c.items()}, default=str),
                )
            ],
        )

    # Shelves
    shelves = fetch_all(ac, "SELECT * FROM tblShelf")
    if APPLY:
        exec_many(
            pg,
            'INSERT INTO "Shelf" ("accessId","stand","shelf") VALUES (%s,%s,%s) ON CONFLICT ("accessId") DO NOTHING',
            [(r["ShelfID"], as_str(r.get("Stand")), as_str(r.get("Shelf"))) for r in shelves],
        )
    report["Shelf"] = len(shelves)

    # --- Deceased hub ---
    funerals_by_tag = {
        r["TagID"]: r
        for r in fetch_all(ac, "SELECT * FROM FuneralRegister WHERE TagID IS NOT NULL")
        if r.get("TagID") is not None
    }
    joined = fetch_all(
        ac,
        """
        SELECT mr.*, dd.FullName, dd.IDNumber, dd.CoD, dd.Gender, dd.CollectPlace AS PlaceID,
               dd.CollectArea, dd.DateDeceased, dd.DeathCertNr, dd.MaritalStatus,
               dd.NOKidNr, dd.NOKRelation, dd.NOKName, dd.NOKContact, dd.CollectAddress,
               dd.PtyID, dd.RemovalBy, dd.WCNr, dd.BookedInDate, dd.ReceivedBy, dd.Notes AS DDNotes,
               dd.BurialOrderNr, dd.BInr, dd.AbridgedDC, dd.Agent, dd.CremationOnly AS DDCremation,
               dd.NOKAdres, dd.ShelfNr AS DDShelf
        FROM MortuaryRegister AS mr
        INNER JOIN DeceaseDetails AS dd ON mr.TagID = dd.TagID
        """,
    )
    print(f"Deceased joined rows: {len(joined)}")

    deceased_rows = []
    nok_rows = []  # (tagNo, name, idNr, address, contact, relation)
    bookout_rows = []  # by tagNo

    for r in joined:
        tag = as_int(r["TagID"])
        if tag is None:
            continue
        place_id = as_int(r.get("PlaceID"))
        place_name = as_str(places.get(place_id, {}).get("CollectPlace")) if place_id else None
        pty_id = as_int(r.get("PtyID"))
        pty_name = as_str(ptys.get(pty_id, {}).get("PropertywithBody")) if pty_id else None
        ut_id = as_int(r.get("RespUndertaker"))
        ut_name = as_str(customers.get(ut_id, {}).get("Company")) if ut_id else None
        if ut_id and not ut_name:
            ut_name = f"Unknown undertaker (#{ut_id})"
        dispatched = as_bool(r.get("Dispatched"))
        status = "BOOKED_OUT" if dispatched else "IN_FRIDGE"
        notes_parts = [as_str(r.get("Notes")), as_str(r.get("DDNotes"))]
        notes = " | ".join([p for p in notes_parts if p]) or None
        funeral = funerals_by_tag.get(tag)
        funeral_date = as_dt(funeral.get("FuneralDate")) if funeral else None
        full_name = as_str(r.get("FullName")) or f"Unknown #{tag}"
        deceased_rows.append(
            (
                tag,
                status,
                as_bool(r.get("Paidfor")),
                full_name,
                as_str(r.get("IDNumber")),
                gender_label(r.get("Gender")),
                as_dt(r.get("DateDeceased")),
                as_str(r.get("CoD")),
                as_str(r.get("MaritalStatus")),
                place_name,
                as_str(r.get("CollectAddress")),
                as_str(r.get("CollectArea")),
                pty_name,
                as_str(r.get("ShelfNr")) or as_str(r.get("DDShelf")),
                as_str(r.get("RemovalBy")),
                as_str(r.get("Agent")),
                ut_name,
                as_str(r.get("WCNr")),
                as_str(r.get("DeathCertNr")),
                as_str(r.get("BurialOrderNr")),
                as_str(r.get("BInr")),
                as_bool(r.get("AbridgedDC")),
                as_bool(r.get("CremateOnly")) or as_bool(r.get("DDCremation")),
                funeral_date,
                as_str(r.get("ReceivedBy")),
                as_dt(r.get("BookedInDate")) or as_dt(r.get("OrigDateIn")),
                notes,
            )
        )
        nok_name = as_str(r.get("NOKName"))
        if nok_name:
            nok_rows.append(
                (
                    tag,
                    nok_name,
                    as_str(r.get("NOKidNr")),
                    as_str(r.get("NOKAdres")),
                    as_str(r.get("NOKContact")),
                    as_str(r.get("NOKRelation")),
                )
            )
        if dispatched:
            bookout_rows.append(
                (
                    tag,
                    ut_name or as_str(r.get("collectedby")),
                    as_dt(r.get("OrigDateIn")) or as_dt(r.get("BookedInDate")),
                    as_dt(r.get("RemoveDate")),
                    as_int(r.get("Mortuarydays")),
                    as_str(r.get("CollectName")),
                    as_str(r.get("ContactNr")),
                    as_str(r.get("VehRegNr")),
                    True,
                    as_bool(r.get("CremateOnly")),
                    as_str(r.get("AdminBy")),
                    as_str(r.get("Notes")),
                )
            )

    report["Deceased"] = len(deceased_rows)
    report["NextOfKin"] = len(nok_rows)
    report["BookOut"] = len(bookout_rows)
    print(f"  deceased={len(deceased_rows)} nok={len(nok_rows)} bookouts={len(bookout_rows)}")

    tag_to_id: dict[int, int] = {}
    if APPLY:
        with pg.cursor() as cur:
            cur.execute('SELECT COUNT(*) FROM "Deceased"')
            existing = cur.fetchone()[0]
        if existing >= 8000:
            print(f"  deceased already present ({existing}) — resuming from map", flush=True)
            with pg.cursor() as cur:
                cur.execute('SELECT id, "tagNo" FROM "Deceased"')
                for did, tno in cur.fetchall():
                    tag_to_id[tno] = did
        else:
            print("  inserting deceased (batched)...", flush=True)
            exec_many(
                pg,
                '''INSERT INTO "Deceased" (
                    "tagNo","status","paid","fullNames","idOrBirthCert","gender","dateDeceased",
                    "causeOfDeath","maritalStatus","collectPlace","streetAddress","area","propertyWithBody",
                    "shelfNr","removalDoneBy","agent","responsibleUndertaker","wcNr","deathCertNr",
                    "burialOrderNr","noticeOfDeathBI","abridgedDeathCert","cremationOnly","funeralDate",
                    "bookedInBy","bookedInDate","notes","createdAt","updatedAt"
                ) VALUES (
                    %s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,NOW(),NOW()
                )
                ON CONFLICT ("tagNo") DO UPDATE SET
                    "status"=EXCLUDED."status",
                    "paid"=EXCLUDED."paid",
                    "fullNames"=EXCLUDED."fullNames",
                    "updatedAt"=NOW()''',
                deceased_rows,
                page=100,
            )
            with pg.cursor() as cur:
                cur.execute('SELECT id, "tagNo" FROM "Deceased"')
                for did, tno in cur.fetchall():
                    tag_to_id[tno] = did
            print(f"  inserted deceased ids: {len(tag_to_id)}", flush=True)

            nok_payload = []
            for tag, name, idnr, addr, tel, rel in nok_rows:
                did = tag_to_id.get(tag)
                if did:
                    nok_payload.append((did, name, idnr, addr, tel, rel))
            print(f"  inserting NOK ({len(nok_payload)})...", flush=True)
            exec_many(
                pg,
                'INSERT INTO "NextOfKin" ("deceasedId","name","idNr","address","contactTel","relation") VALUES (%s,%s,%s,%s,%s,%s)',
                nok_payload,
            )

        with pg.cursor() as cur:
            cur.execute('SELECT COUNT(*) FROM "BookOut"')
            bo_count = cur.fetchone()[0]
        if bo_count < 1000:
            bo_payload = []
            for tag, *rest in bookout_rows:
                did = tag_to_id.get(tag)
                if did:
                    bo_payload.append((did, *rest))
            print(f"  inserting book-outs ({len(bo_payload)})...", flush=True)
            exec_many(
                pg,
                '''INSERT INTO "BookOut" ("deceasedId","companyUndertaker","bookedInOn","bookedOutOn","daysIn","companyRep","contactNr","vehicleRegNr","dispatched","bookOutForCremation","bookedOutBy","notes","createdAt","updatedAt")
                   VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,NOW(),NOW()) ON CONFLICT ("deceasedId") DO NOTHING''',
                bo_payload,
                page=100,
            )
        else:
            print(f"  book-outs already present ({bo_count})", flush=True)

    # Body movements
    moves = fetch_all(ac, "SELECT * FROM BodyMovement")
    move_payload = []
    for r in moves:
        tag = as_int(r.get("TagID"))
        did = tag_to_id.get(tag) if APPLY else None
        if APPLY and not did:
            continue
        move_payload.append(
            (
                as_int(r.get("BodMovID")),
                did if APPLY else 0,
                as_dt(r.get("MoveDate")) or datetime.utcnow(),
                strip_html(r.get("Description")),
                as_str(r.get("Record Created by")),
                strip_html(r.get("Description")),
            )
        )
    if APPLY:
        exec_many(
            pg,
            'INSERT INTO "BodyMovement" ("accessId","deceasedId","movedAt","reason","handledBy","notes") VALUES (%s,%s,%s,%s,%s,%s)',
            move_payload,
        )
    report["BodyMovement"] = len(moves)
    print(f"BodyMovement: {len(moves)}")

    # Fridge checks
    fridge = fetch_all(ac, "SELECT * FROM tblFridgeCheck")
    fridge_payload = []
    for r in fridge:
        tag = as_int(r.get("TagNr"))
        ut_id = as_int(r.get("UnderTaker"))
        ut_name = as_str(customers.get(ut_id, {}).get("Company")) if ut_id else as_str(r.get("UnderTaker"))
        fridge_payload.append(
            (
                as_int(r.get("FChkID")),
                tag or 0,
                tag_to_id.get(tag) if APPLY and tag else None,
                as_dt(r.get("DateIn")),
                as_str(r.get("Deceased")),
                ut_id,
                ut_name,
                as_dt(r.get("DoneOn")),
                as_str(r.get("DoneBy")),
                as_str(r.get("DoneTime")),
                as_int(r.get("DaysIn")),
                as_bool(r.get("Cremate")),
                as_str(r.get("RAK")),
                as_str(r.get("Notes")),
            )
        )
    if APPLY:
        print(f"  inserting fridge checks ({len(fridge_payload)})...", flush=True)
        exec_many(
            pg,
            '''INSERT INTO "FridgeCheck" ("accessId","tagNo","deceasedId","dateIn","deceasedName","undertakerId","undertaker","doneOn","doneBy","doneTime","daysIn","cremate","rak","notes")
               VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s) ON CONFLICT ("accessId") DO NOTHING''',
            fridge_payload,
            page=500,
        )
    report["FridgeCheck"] = len(fridge_payload)
    print(f"FridgeCheck: {len(fridge_payload)}")

    # Barcodes
    barcodes = fetch_all(ac, "SELECT * FROM DeceasedBarcodes")
    bc_payload = []
    for i, r in enumerate(barcodes, start=1):
        tag = as_int(r.get("TagID"))
        bc_payload.append(
            (
                as_int(r.get("DeceasedBarCode")) or i,
                as_str(r.get("DeceasedBarCode")),
                as_str(r.get("DeceasedCode")),
                tag,
                tag_to_id.get(tag) if APPLY and tag else None,
                as_str(r.get("DeceasedName")),
                as_str(r.get("CollectPlace")),
                as_str(r.get("Company")),
                as_bool(r.get("BookedIn")) if r.get("BookedIn") is not None else None,
                as_dt(r.get("CreatedOn")),
                as_str(r.get("CreatedBy")),
            )
        )
    if APPLY:
        exec_many(
            pg,
            '''INSERT INTO "DeceasedBarcode" ("accessId","barcode","deceasedCode","tagNo","deceasedId","deceasedName","collectPlace","company","bookedIn","createdOn","createdBy")
               VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s) ON CONFLICT ("accessId") DO NOTHING''',
            bc_payload,
        )
    report["DeceasedBarcode"] = len(bc_payload)
    print(f"DeceasedBarcode: {len(bc_payload)}")

    # Cremations
    crems = fetch_all(ac, "SELECT * FROM Cremations")
    crem_payload = []
    for r in crems:
        tag = as_int(r.get("DeceasedID"))
        crem_payload.append(
            (
                as_int(r.get("CrematID")),
                as_str(r.get("FullNames")),
                as_str(r.get("IDNr")),
                tag,
                as_dt(r.get("DateofCremation")),
                as_dt(r.get("DateSent")),
                as_str(r.get("certifnr")),
                as_dt(r.get("AshCollectedOn")),
                as_str(r.get("AshCollectedBy")),
                as_dt(r.get("AshReceivedOn")),
                as_str(r.get("Cremnotes")),
                as_str(r.get("ContactNr")),
                as_str(r.get("CoffinType")),
                as_str(r.get("DeliveredBy")),
                as_str(r.get("ResponsibleUT")),
                as_bool(r.get("DeathCert")) if r.get("DeathCert") is not None else None,
                as_bool(r.get("BurialOrder")) if r.get("BurialOrder") is not None else None,
                as_bool(r.get("AllDocsRcvd")) if r.get("AllDocsRcvd") is not None else None,
                as_dt(r.get("DeliveredOn")),
                as_dt(r.get("TripDate")),
                as_str(r.get("SentTo")),
                as_bool(r.get("isSent")) if r.get("isSent") is not None else None,
                as_dt(r.get("SunRise")),
                as_dt(r.get("SunSet")),
                as_int(r.get("Yearid")),
                None,
            )
        )
    if APPLY:
        exec_many(
            pg,
            '''INSERT INTO "Cremation" ("accessId","fullNames","idNr","tagNo","dateOfCremation","dateSent","certificateNr","ashCollectedOn","ashCollectedBy","ashReceivedOn","notes","contactNr","coffinType","deliveredBy","responsibleUt","deathCert","burialOrder","allDocsRcvd","deliveredOn","tripDate","sentTo","isSent","sunRise","sunSet","yearId","rawJson")
               VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s) ON CONFLICT ("accessId") DO NOTHING''',
            crem_payload,
        )
    report["Cremation"] = len(crem_payload)
    print(f"Cremation: {len(crem_payload)}")

    # Funerals
    funs = fetch_all(ac, "SELECT * FROM FuneralRegister")
    fun_payload = []
    for r in funs:
        tag = as_int(r.get("TagID"))
        fun_payload.append(
            (
                as_int(r.get("FRegID")),
                tag,
                tag_to_id.get(tag) if APPLY and tag else None,
                as_str(r.get("Deceased")),
                as_dt(r.get("DateOfDeath")),
                as_str(r.get("CauseOfDeath")),
                as_str(r.get("ResonsibleUndertaker")),
                as_str(r.get("BodyPrep")),
                as_str(r.get("HomeAddress")),
                as_str(r.get("HomeServiceTime")),
                as_str(r.get("ServiceType")),
                as_dt(r.get("ServiceDate")),
                as_str(r.get("Cemetery")),
                as_str(r.get("GraveType")),
                as_str(r.get("GraveDocuments")),
                as_dt(r.get("FuneralDate")),
                as_bool(r.get("AllArranged")) if r.get("AllArranged") is not None else None,
                as_dt(r.get("DateIn")),
                as_str(r.get("Notes")),
                as_str(r.get("ChurchAddress")),
                as_str(r.get("ServiceAt")),
                as_str(r.get("ChurchServiceTime")),
                as_int(r.get("YearID")),
            )
        )
    if APPLY:
        exec_many(
            pg,
            '''INSERT INTO "FuneralArrangement" ("accessId","tagNo","deceasedId","deceasedName","dateOfDeath","causeOfDeath","responsibleUndertaker","bodyPrep","homeAddress","homeServiceTime","serviceType","serviceDate","cemetery","graveType","graveDocuments","funeralDate","allArranged","dateIn","notes","churchAddress","serviceAt","churchServiceTime","yearId")
               VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s) ON CONFLICT ("accessId") DO NOTHING''',
            fun_payload,
        )
    report["FuneralArrangement"] = len(fun_payload)

    fun_items = fetch_all(ac, "SELECT * FROM FunArrItems")
    fi_payload = []
    for r in fun_items:
        tag = as_int(r.get("TagID"))
        fi_payload.append(
            (
                as_int(r.get("FunArrID")),
                tag,
                tag_to_id.get(tag) if APPLY and tag else None,
                as_int(r.get("ItemID")),
                as_str(r.get("ItemDiens")),
                as_float(r.get("Prys")),
                as_dt(r.get("ServiceDate")),
            )
        )
    if APPLY:
        exec_many(
            pg,
            'INSERT INTO "FuneralItem" ("accessId","tagNo","deceasedId","itemId","itemService","price","serviceDate") VALUES (%s,%s,%s,%s,%s,%s,%s) ON CONFLICT ("accessId") DO NOTHING',
            fi_payload,
        )
    report["FuneralItem"] = len(fi_payload)
    print(f"Funerals: {len(fun_payload)} items={len(fi_payload)}")

    # POLIS
    holders = fetch_all(ac, "SELECT * FROM PolicyHolders")
    pol_id_map: dict[int, int] = {}
    holder_payload = []
    for r in holders:
        aid = as_int(r.get("PolID"))
        holder_payload.append(
            (
                aid,
                as_str(r.get("MMNames")),
                as_str(r.get("MMSurname")),
                as_str(r.get("MMAddress")),
                as_str(r.get("MainIDNr")),
                as_dt(r.get("MainDoB")),
                as_str(r.get("Nationality")),
                as_str(r.get("BirthCountry")),
                as_str(r.get("ResideCountry")),
                as_str(r.get("Category")),
                as_str(r.get("Occupation")),
                as_str(r.get("MMEmail")),
                as_str(r.get("FundSource")),
                as_str(r.get("MainCity")),
                as_str(r.get("MainPCode")),
                as_str(r.get("MainProvince")),
                as_str(r.get("MainHTel")),
                as_str(r.get("MainWTel")),
                as_str(r.get("MainCellNr")),
                as_str(r.get("MainStatus")),
                as_dt(r.get("PolEntryDate")),
                as_dt(r.get("CoverStart")),
                as_str(r.get("AgentPolNr")),
                as_str(r.get("SchemeCode")),
                as_str(r.get("Notes")),
                as_str(r.get("SVFPolNr")),
                as_dt(r.get("MainStatusDate")),
                as_str(r.get("Branch")),
                as_int(r.get("MainAge")),
                as_bool(r.get("hasSpouse")) if r.get("hasSpouse") is not None else None,
                as_bool(r.get("hasDepend")) if r.get("hasDepend") is not None else None,
                as_int(r.get("AgentID")),
            )
        )
    if APPLY:
        print(f"  inserting policy holders ({len(holder_payload)})...", flush=True)
        exec_many(
            pg,
            '''INSERT INTO "PolicyHolder" (
                "accessId","firstNames","surname","address","idNr","dateOfBirth","nationality","birthCountry","resideCountry",
                "category","occupation","email","fundSource","city","postalCode","province","homeTel","workTel","cellNr","status",
                "entryDate","coverStart","agentPolNr","schemeCode","notes","svfPolNr","statusDate","branch","age","hasSpouse","hasDepend","agentId"
            ) VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
            ON CONFLICT ("accessId") DO UPDATE SET "svfPolNr"=EXCLUDED."svfPolNr"''',
            holder_payload,
        )
        with pg.cursor() as cur:
            cur.execute('SELECT id, "accessId" FROM "PolicyHolder"')
            for pid, a in cur.fetchall():
                pol_id_map[a] = pid
    report["PolicyHolder"] = len(holders)
    print(f"PolicyHolder: {len(holders)}", flush=True)

    spouses = fetch_all(ac, "SELECT * FROM PHSpouse")
    if APPLY:
        exec_many(
            pg,
            '''INSERT INTO "PolicySpouse" ("accessPolId","policyHolderId","firstNames","surname","idNr","dateOfBirth","relationship","address","city","postalCode","province","homeTel","workTel","cell","email","age","status","notes","accessSpouseId")
               VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)''',
            [
                (
                    as_int(r.get("PolID")),
                    pol_id_map.get(as_int(r.get("PolID"))),
                    as_str(r.get("SpouseNames")),
                    as_str(r.get("SpouseSurname")),
                    as_str(r.get("SpouseIDNumber")),
                    as_dt(r.get("SpouseDoB")),
                    as_str(r.get("Relationship")),
                    as_str(r.get("SpouseAddress")),
                    as_str(r.get("SpouseCity")),
                    as_str(r.get("SpousePCode")),
                    as_str(r.get("SProvince")),
                    as_str(r.get("SpouseHTel")),
                    as_str(r.get("SpouseWTel")),
                    as_str(r.get("SpouseCell")),
                    as_str(r.get("SpouseEmail")),
                    as_int(r.get("SpouseAge")),
                    as_str(r.get("SpouseStatus")),
                    as_str(r.get("Notes")),
                    as_int(r.get("SpouseID")),
                )
                for r in spouses
                if pol_id_map.get(as_int(r.get("PolID")))
            ],
        )
    report["PolicySpouse"] = len(spouses)

    bens = fetch_all(ac, "SELECT * FROM PHBeneficiary")
    if APPLY:
        exec_many(
            pg,
            '''INSERT INTO "PolicyBeneficiary" ("accessPolId","policyHolderId","surname","firstNames","address","idNr","dateOfBirth","city","postalCode","province","homeTel","cellNr","workTel","email","occupation","age","status","notes")
               VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)''',
            [
                (
                    as_int(r.get("PolID")),
                    pol_id_map.get(as_int(r.get("PolID"))),
                    as_str(r.get("BenSurname")),
                    as_str(r.get("BenNames")),
                    as_str(r.get("BenAddress")),
                    as_str(r.get("BenIDNr")),
                    as_dt(r.get("BenDoB")),
                    as_str(r.get("BenCity")),
                    as_str(r.get("BenPCode")),
                    as_str(r.get("BenProvince")),
                    as_str(r.get("BenHTel")),
                    as_str(r.get("BenCellNr")),
                    as_str(r.get("BenWTel")),
                    as_str(r.get("BenEmail")),
                    as_str(r.get("BenOccup")),
                    as_int(r.get("BenAge")),
                    as_str(r.get("BenStatus")),
                    as_str(r.get("Notes")),
                )
                for r in bens
                if pol_id_map.get(as_int(r.get("PolID")))
            ],
        )

    phagents = fetch_all(ac, "SELECT * FROM PHAgents")
    if APPLY:
        exec_many(
            pg,
            '''INSERT INTO "PolicyAgentLink" ("accessId","accessPolId","policyHolderId","agentId","deceased","premPaid","lapsed","claimSubmitted","waitForPayment","claimPaid")
               VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s) ON CONFLICT ("accessId") DO NOTHING''',
            [
                (
                    as_int(r.get("PHAgtID")),
                    as_int(r.get("PolHid")),
                    pol_id_map.get(as_int(r.get("PolHid"))),
                    as_int(r.get("AgentID")),
                    as_bool(r.get("Deceased")) if r.get("Deceased") is not None else None,
                    as_bool(r.get("PremPd")) if r.get("PremPd") is not None else None,
                    as_bool(r.get("Lapsed")) if r.get("Lapsed") is not None else None,
                    as_bool(r.get("ClaimSubmitted")) if r.get("ClaimSubmitted") is not None else None,
                    as_bool(r.get("Wait4Payment")) if r.get("Wait4Payment") is not None else None,
                    as_bool(r.get("ClaimPaid")) if r.get("ClaimPaid") is not None else None,
                )
                for r in phagents
            ],
        )

    # Flatten newDependants
    deps = fetch_all(ac, "SELECT * FROM newDependants")
    dep_payload = []
    for r in deps:
        aid = as_int(r.get("DependID"))
        pol = as_int(r.get("PolID"))
        pid = pol_id_map.get(pol) if APPLY else None
        if APPLY and not pid:
            continue
        notes = as_str(r.get("DepNotes"))
        for slot in range(1, 7):
            name = as_str(r.get(f"DepName{slot}"))
            surname = as_str(r.get(f"DepSurName{slot}"))
            if not name and not surname:
                continue
            dep_payload.append(
                (
                    aid,
                    slot,
                    pid if APPLY else 0,
                    name,
                    surname,
                    as_str(r.get(f"IDNrDep{slot}")),
                    as_str(r.get(f"StatusDep{slot}")),
                    as_int(r.get(f"AgeDep{slot}")),
                    as_bool(r.get(f"Student{slot}")) if r.get(f"Student{slot}") is not None else None,
                    as_bool(r.get(f"InUse{slot}")) if r.get(f"InUse{slot}") is not None else None,
                    notes,
                )
            )
    if APPLY:
        exec_many(
            pg,
            '''INSERT INTO "PolicyDependant" ("accessId","slot","policyHolderId","firstName","surname","idNr","status","age","student","inUse","notes")
               VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s) ON CONFLICT ("accessId","slot") DO NOTHING''',
            dep_payload,
        )
    report["PolicyDependant"] = len(dep_payload)
    print(f"Policy dependant slots: {len(dep_payload)}")

    # Premies
    cats = fetch_all(ac, "SELECT * FROM PremieCategory")
    if APPLY:
        exec_many(
            pg,
            'INSERT INTO "PremieCategory" ("accessId","catCode","name","ageGroup") VALUES (%s,%s,%s,%s) ON CONFLICT ("accessId") DO NOTHING',
            [(r["PremCatID"], as_str(r.get("CatCode")), as_str(r.get("PremieCategory")), as_str(r.get("AgeGroup"))) for r in cats],
        )
    prems = fetch_all(ac, "SELECT * FROM Premies")
    if APPLY:
        exec_many(
            pg,
            '''INSERT INTO "Premie" ("accessId","memberCategory","premieCode","description","coverAmt","premieAmt","riskPremie","ageStart","ageEnd","funeralCover")
               VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s) ON CONFLICT ("accessId") DO NOTHING''',
            [
                (
                    r["PremID"],
                    as_str(r.get("MemberCategory")),
                    as_str(r.get("PremieCode")),
                    as_str(r.get("Description")),
                    as_float(r.get("CoverAmt")),
                    as_float(r.get("PremieAmt")),
                    as_float(r.get("RiskPremie")),
                    as_int(r.get("AgeStart")),
                    as_int(r.get("AgEnd")),
                    as_bool(r.get("FuneralCover")) if r.get("FuneralCover") is not None else None,
                )
                for r in prems
            ],
        )

    cps = fetch_all(ac, "SELECT * FROM ClientPolicies")
    if APPLY:
        exec_many(
            pg,
            '''INSERT INTO "ClientPolicy" ("accessId","premieId","svfPol","category","customerId","accessPolId","policyHolderId","riskPremie","coverAmt","premie","entryDate","funeralCover","notes")
               VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s) ON CONFLICT ("accessId") DO NOTHING''',
            [
                (
                    r["ClintPolID"],
                    as_int(r.get("PremID")),
                    as_str(r.get("SVFPol")),
                    as_str(r.get("Category")),
                    as_int(r.get("CustID")),
                    as_int(r.get("PolID")),
                    pol_id_map.get(as_int(r.get("PolID"))),
                    as_float(r.get("RiskPremie")),
                    as_float(r.get("CoverAmt")),
                    as_float(r.get("Premie")),
                    as_dt(r.get("PolEntryDate")),
                    as_bool(r.get("FuneralCover")) if r.get("FuneralCover") is not None else None,
                    as_str(r.get("Notes")),
                )
                for r in cps
            ],
        )

    over21 = fetch_all(ac, "SELECT * FROM Over21")
    if APPLY:
        exec_many(
            pg,
            '''INSERT INTO "Over21Record" ("accessId","svfPolNr","customerId","accessPolId","policyHolderId","mainMember","agentPolNr","dependant","dependantId","age","notes")
               VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s) ON CONFLICT ("accessId") DO NOTHING''',
            [
                (
                    r["Over21ID"],
                    as_str(r.get("SVFPolNr")),
                    as_int(r.get("CustID")),
                    as_int(r.get("PolID")),
                    pol_id_map.get(as_int(r.get("PolID"))),
                    as_str(r.get("MainMember")),
                    as_str(r.get("AgentPolNr")),
                    as_str(r.get("Dependant")),
                    as_str(r.get("DependantID")),
                    as_int(r.get("Ouderdom")),
                    as_str(r.get("Notes")),
                )
                for r in over21
            ],
        )

    # Billing
    items = fetch_all(ac, "SELECT * FROM ItemService")
    if APPLY:
        exec_many(
            pg,
            '''INSERT INTO "ItemService" ("accessId","itemCode","barCode","name","description","cost","unitQty","categoryId","vatable")
               VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s) ON CONFLICT ("accessId") DO NOTHING''',
            [
                (
                    r["ItemID"],
                    as_str(r.get("ItemCode")),
                    as_str(r.get("BarCode")),
                    as_str(r.get("ItemName")),
                    as_str(r.get("ItemDescription")),
                    as_float(r.get("ItemCost")),
                    as_float(r.get("UnitQty")),
                    as_int(r.get("ItemCatID")),
                    as_bool(r.get("VATable")) if r.get("VATable") is not None else None,
                )
                for r in items
            ],
        )

    invs = fetch_all(ac, "SELECT * FROM Invoices")
    inv_id_map: dict[int, int] = {}
    if APPLY:
        with pg.cursor() as cur:
            for r in invs:
                tag = as_int(r.get("TagID"))
                cur.execute(
                    '''INSERT INTO "Invoice" ("accessId","tagNo","deceasedId","invoiceDate","dueDate","employeeId","customerId","notes","removalBy")
                       VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s) ON CONFLICT ("accessId") DO UPDATE SET "notes"=EXCLUDED."notes" RETURNING id, "accessId"''',
                    (
                        as_int(r.get("InvoiceID")),
                        tag,
                        tag_to_id.get(tag) if tag else None,
                        as_dt(r.get("InvoiceDate")),
                        as_dt(r.get("DueDate")),
                        as_int(r.get("EmployeeID")),
                        as_int(r.get("CustomerID")),
                        as_str(r.get("Notes")),
                        as_str(r.get("RemovalBy")),
                    ),
                )
                iid, aid = cur.fetchone()
                inv_id_map[aid] = iid

    lines = fetch_all(ac, "SELECT * FROM InvoiceItemService")
    if APPLY:
        exec_many(
            pg,
            '''INSERT INTO "InvoiceLine" ("accessId","invoiceId","itemId","quantity","unitPrice","discount","tax","notes","trackingNr")
               VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s) ON CONFLICT ("accessId") DO NOTHING''',
            [
                (
                    r["InvItemID"],
                    inv_id_map.get(as_int(r.get("InvoiceID"))),
                    as_int(r.get("ItemID")),
                    as_float(r.get("Quantity")),
                    as_float(r.get("UnitPrice")),
                    as_float(r.get("Discount")),
                    as_float(r.get("Tax")),
                    as_str(r.get("Notes")),
                    as_str(r.get("TrackingNr")),
                )
                for r in lines
                if inv_id_map.get(as_int(r.get("InvoiceID")))
            ],
        )

    pms = fetch_all(ac, "SELECT * FROM [Payment Methods]")
    if APPLY:
        exec_many(
            pg,
            'INSERT INTO "PaymentMethod" ("accessId","name","creditCard") VALUES (%s,%s,%s) ON CONFLICT ("accessId") DO NOTHING',
            [(r["PaymentMethodID"], as_str(r.get("PaymentMethod")), as_bool(r.get("CreditCard")) if r.get("CreditCard") is not None else None) for r in pms],
        )
    pts = fetch_all(ac, "SELECT * FROM PaymentTerms")
    if APPLY:
        exec_many(
            pg,
            'INSERT INTO "PaymentTerm" ("accessId","name") VALUES (%s,%s) ON CONFLICT ("accessId") DO NOTHING',
            [(r["PayTermID"], as_str(r.get("PaymentTerm"))) for r in pts],
        )

    pays = fetch_all(ac, "SELECT * FROM Payments")
    if APPLY:
        exec_many(
            pg,
            '''INSERT INTO "Payment" ("accessId","accessPolId","policyHolderId","customerId","amount","discount","paymentDate","receiptNr","paymentMethodId","premieId","agentId","policyNo","rawJson")
               VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s) ON CONFLICT ("accessId") DO NOTHING''',
            [
                (
                    r["PaymentID"],
                    as_int(r.get("PolID")),
                    pol_id_map.get(as_int(r.get("PolID"))),
                    as_int(r.get("CustomerID")),
                    as_float(r.get("PaymentAmount")),
                    as_float(r.get("Discount")),
                    as_dt(r.get("PaymentDate")),
                    as_str(r.get("ReceiptNr")),
                    as_int(r.get("PaymentMethodID")),
                    as_int(r.get("PremieID")),
                    as_int(r.get("AgentID")),
                    as_str(r.get("PolicyNo")),
                    json.dumps({k: (v.isoformat() if isinstance(v, (datetime, date)) else v) for k, v in r.items()}, default=str),
                )
                for r in pays
            ],
        )

    # Bills and receiving
    bills = fetch_all(ac, "SELECT * FROM [BILLS and COINS]")
    if APPLY:
        exec_many(
            pg,
            'INSERT INTO "BillCoinEntry" ("accessId","rawJson") VALUES (%s,%s) ON CONFLICT ("accessId") DO NOTHING',
            [
                (
                    as_int(r.get("BILLID")) or i,
                    json.dumps({k: (v.isoformat() if isinstance(v, (datetime, date)) else v) for k, v in r.items()}, default=str),
                )
                for i, r in enumerate(bills, start=1)
            ],
        )
    recv = fetch_all(ac, "SELECT * FROM [Receiving Register]")
    if APPLY:
        exec_many(
            pg,
            '''INSERT INTO "ReceivingRange" ("accessId","rangeStart","rangeEnd","yearId","printed","printedOn","createdOn")
               VALUES (%s,%s,%s,%s,%s,%s,%s) ON CONFLICT ("accessId") DO NOTHING''',
            [
                (
                    as_int(r.get("RangeID")),
                    as_int(r.get("Range Start")),
                    as_int(r.get("Range End")),
                    as_int(r.get("YearID")),
                    as_bool(r.get("Printed")) if r.get("Printed") is not None else None,
                    as_dt(r.get("PrintedOn")),
                    as_dt(r.get("Created")),
                )
                for r in recv
            ],
        )

    # Audit / schedule / employees / users (no passwords)
    audits = fetch_all(ac, "SELECT * FROM tblAuditTrail")
    if APPLY:
        exec_many(
            pg,
            '''INSERT INTO "LegacyAuditEvent" ("accessId","tableName","fieldName","recordId","oldValue","newValue","changeDate","changeBy")
               VALUES (%s,%s,%s,%s,%s,%s,%s,%s) ON CONFLICT ("accessId") DO NOTHING''',
            [
                (
                    as_int(r.get("ChangeID")),
                    as_str(r.get("TableName")),
                    as_str(r.get("Fieldname")),
                    as_str(r.get("RecordID")),
                    as_str(r.get("OldValue"), 2000),
                    as_str(r.get("NewValue"), 2000),
                    as_dt(r.get("ChangeDate")),
                    as_str(r.get("ChangeBy")),
                )
                for r in audits
            ],
        )
    report["LegacyAuditEvent"] = len(audits)

    sched = fetch_all(ac, "SELECT * FROM tblSchedule")
    if APPLY:
        exec_many(
            pg,
            '''INSERT INTO "ScheduleEntry" ("accessId","schedType","nokName","bookingDate","bookingTime","typeId","deceasedName","undertaker","status","notes")
               VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s) ON CONFLICT ("accessId") DO NOTHING''',
            [
                (
                    as_int(r.get("Schedule_ID")),
                    as_str(r.get("SchedType")),
                    as_str(r.get("NOKName")),
                    as_dt(r.get("BookingDate")),
                    as_str(r.get("BookingTime")),
                    as_int(r.get("TypeID")),
                    as_str(r.get("Deceased")),
                    as_str(r.get("UnderTaker")),
                    as_str(r.get("Status")),
                    as_str(r.get("Notes")),
                )
                for r in sched
            ],
        )

    emps = fetch_all(ac, "SELECT * FROM Employees")
    if APPLY:
        exec_many(
            pg,
            '''INSERT INTO "LegacyEmployee" ("accessId","firstName","lastName","address","city","phone","cell","email","jobTitle","idNumber","startDate","shortName","status")
               VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s) ON CONFLICT ("accessId") DO NOTHING''',
            [
                (
                    r["EmployeeID"],
                    as_str(r.get("FirstName")),
                    as_str(r.get("LastName")),
                    as_str(r.get("Address")),
                    as_str(r.get("City")),
                    as_str(r.get("PhoneNumber")),
                    as_str(r.get("CellNumber")),
                    as_str(r.get("EmailName")),
                    as_str(r.get("JobTitle")),
                    as_str(r.get("IDNumber")),
                    as_dt(r.get("StartDate")),
                    as_str(r.get("Shortname")),
                    as_str(r.get("EmplStatus")),
                )
                for r in emps
            ],
        )

    users = fetch_all(ac, "SELECT * FROM tblUsers")
    if APPLY:
        exec_many(
            pg,
            'INSERT INTO "LegacyUser" ("userName","active","accessLevel","employeeId") VALUES (%s,%s,%s,%s) ON CONFLICT ("userName") DO NOTHING',
            [
                (
                    as_str(r.get("UserName")) or f"user{i}",
                    as_bool(r.get("Active")) if r.get("Active") is not None else None,
                    as_str(r.get("AccessLevel")),
                    as_int(r.get("EmployeeID")),
                )
                for i, r in enumerate(users, start=1)
            ],
        )
    print(f"Legacy users imported (no passwords): {len(users)}")

    # Named simple lookups
    try:
        distrikte = fetch_all(ac, "SELECT * FROM Distrikte")
        if distrikte:
            idc = list(distrikte[0].keys())[0]
            namec = next((k for k in distrikte[0] if k != idc), idc)
            if APPLY:
                exec_many(
                    pg,
                    'INSERT INTO "District" ("accessId","name") VALUES (%s,%s) ON CONFLICT ("accessId") DO NOTHING',
                    [(as_int(r.get(idc)) or i, as_str(r.get(namec)) or str(i)) for i, r in enumerate(distrikte, start=1)],
                )
            report["District"] = len(distrikte)
    except Exception as exc:
        print(f"  skip Distrikte: {exc}")

    try:
        provs = fetch_all(ac, "SELECT * FROM Provinsie")
        if provs:
            idc = list(provs[0].keys())[0]
            namec = next((k for k in provs[0] if k != idc), idc)
            if APPLY:
                exec_many(
                    pg,
                    'INSERT INTO "Province" ("accessId","name") VALUES (%s,%s) ON CONFLICT ("accessId") DO NOTHING',
                    [(as_int(r.get(idc)) or i, as_str(r.get(namec)) or str(i)) for i, r in enumerate(provs, start=1)],
                )
            report["Province"] = len(provs)
    except Exception as exc:
        print(f"  skip Provinsie: {exc}")

    try:
        ctypes = fetch_all(ac, "SELECT * FROM CustomerType")
        if ctypes:
            idc = list(ctypes[0].keys())[0]
            namec = next((k for k in ctypes[0] if "Type" in k or "Name" in k or k != idc), idc)
            if APPLY:
                exec_many(
                    pg,
                    'INSERT INTO "CustomerType" ("accessId","name") VALUES (%s,%s) ON CONFLICT ("accessId") DO NOTHING',
                    [(as_int(r.get(idc)) or i, as_str(r.get(namec)) or str(i)) for i, r in enumerate(ctypes, start=1)],
                )
            report["CustomerType"] = len(ctypes)
    except Exception as exc:
        print(f"  skip CustomerType: {exc}")

    # Generic raw-json reference dumps
    raw_maps = [
        ("Periodes", "Period", None),
        ("TransactYear", "TransactYear", None),
        ("MonthList", "MonthList", None),
        ("Product Category", "ProductCategory", None),
        ("DorpProvinsie", "TownProvince", None),
        ("Districts", "DistrictArea", None),
        ("Suburbs", "Suburb", None),
        ("Strings", "UiString", None),
        ("Shippers", "Shipper", None),
        ("Suppliers", "Supplier", None),
        ("Orders Status", "OrderStatus", None),
        ("Order Details Status", "OrderDetailStatus", None),
        ("Orders Tax Status", "OrderTaxStatus", None),
        ("Purchase Order Status", "PurchaseOrderStatus", None),
        ("Sales Reports", "SalesReportDef", None),
        ("tblVisitType", "VisitType", None),
        ("User Profiles", "UserProfile", None),
        ("Privileges", "Privilege", None),
        ("Employee Position", "EmployeePosition", None),
        ("Employee Privileges", "EmployeePrivilege", None),
        ("Widgets", "Widget", None),
        ("tluAccessLevel", "AccessLevel", None),
        ("tblStatus", "LegacyStatus", None),
        ("tblAdmin", "LegacyAdminSetting", None),
        ("tblLoginSessions", "LegacyLoginSession", None),
    ]
    # Fix unknown PK names by probing first column
    for access_table, pg_table, id_hint in raw_maps:
        try:
            sample = fetch_all(ac, f"SELECT TOP 1 * FROM [{access_table}]")
        except Exception as exc:
            print(f"  skip {access_table}: {exc}")
            continue
        id_col = id_hint
        if sample and not id_col:
            id_col = list(sample[0].keys())[0]
        # For large tables still import
        n = import_raw_json_table(access, pg, access_table, pg_table, id_col)
        report[pg_table] = n

    if APPLY:
        pg.commit()
        print("\nCOMMITTED to Postgres.")
    else:
        print("\nDry-run complete — no writes.")

    print("\nValidation summary (Access-side counts imported):")
    for k, v in sorted(report.items()):
        print(f"  {k}: {v}")

    if APPLY:
        with pg.cursor() as cur:
            checks = [
                ("Deceased", 'SELECT COUNT(*) FROM "Deceased"'),
                ("FridgeCheck", 'SELECT COUNT(*) FROM "FridgeCheck"'),
                ("Cremation", 'SELECT COUNT(*) FROM "Cremation"'),
                ("PolicyHolder", 'SELECT COUNT(*) FROM "PolicyHolder"'),
                ("IN_FRIDGE", """SELECT COUNT(*) FROM "Deceased" WHERE status='IN_FRIDGE'"""),
            ]
            print("\nPostgres counts:")
            for label, sql in checks:
                cur.execute(sql)
                print(f"  {label}: {cur.fetchone()[0]}")

    access.close()
    if pg:
        pg.close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
