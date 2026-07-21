"""Dry-run Access → Postgres import report (no writes).

Reads ACCESS_* from .env and prints mapping stats / issues.
"""

from __future__ import annotations

import re
from collections import Counter
from pathlib import Path

import pyodbc

ROOT = Path(__file__).resolve().parents[1]
ENV_PATH = ROOT / ".env"


def load_env(path: Path) -> dict[str, str]:
    env: dict[str, str] = {}
    if not path.exists():
        return env
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, _, value = line.partition("=")
        env[key.strip()] = value.strip().strip('"').strip("'")
    return env


def strip_html(value: object) -> str:
    if value is None:
        return ""
    text = re.sub(r"<[^>]+>", " ", str(value))
    return re.sub(r"\s+", " ", text).strip()


def gender_label(code: object) -> str:
    if code == 1:
        return "MALE"
    if code == 2:
        return "FEMALE"
    return "UNKNOWN"


def main() -> int:
    env = load_env(ENV_PATH)
    db_path = env.get("ACCESS_DB_PATH", "")
    password = env.get("ACCESS_DB_PASSWORD", "")
    if not db_path or not Path(db_path).exists():
        print(f"Database not found: {db_path}")
        return 1

    cs = f"DRIVER={{Microsoft Access Driver (*.mdb, *.accdb)}};DBQ={db_path};"
    if password:
        cs += f"PWD={password};"
    conn = pyodbc.connect(cs)
    cur = conn.cursor()

    print("=" * 60)
    print("ACCESS IMPORT DRY-RUN REPORT")
    print(f"Source: {db_path}")
    print("=" * 60)

    # Lookups
    cur.execute("SELECT ID, Company FROM Customers")
    customers = {row[0]: (row[1] or "").strip() for row in cur.fetchall()}
    cur.execute("SELECT PlaceID, CollectPlace FROM CollectPlace")
    places = {row[0]: (row[1] or "").strip() for row in cur.fetchall()}
    cur.execute("SELECT PtyID, PropertywithBody FROM [PTYwithBody]")
    ptys = {row[0]: (row[1] or "").strip() for row in cur.fetchall()}

    cur.execute(
        """
        SELECT mr.TagID, mr.Dispatched, mr.Paidfor, mr.RespUndertaker, mr.ShelfNr,
               mr.CremateOnly, mr.RemoveDate, mr.Mortuarydays,
               dd.FullName, dd.Gender, dd.CollectPlace, dd.Agent, dd.PtyID,
               dd.NOKName, dd.IDNumber, dd.DateDeceased
        FROM MortuaryRegister AS mr
        INNER JOIN DeceaseDetails AS dd ON mr.TagID = dd.TagID
        """
    )
    rows = cur.fetchall()

    empty_names = 0
    missing_undertaker = 0
    missing_place = 0
    in_fridge = 0
    booked_out = 0
    paid = 0
    genders: Counter[str] = Counter()
    undertaker_names: set[str] = set()
    agent_names: set[str] = set()
    place_names: set[str] = set()
    nok_count = 0
    bookout_with_date = 0
    unresolved_undertaker_ids: Counter[int] = Counter()
    unresolved_place_ids: Counter[int] = Counter()

    for r in rows:
        (
            tag_id,
            dispatched,
            paidfor,
            resp_ut,
            shelf,
            cremate,
            remove_date,
            days,
            full_name,
            gender,
            place_id,
            agent,
            pty_id,
            nok_name,
            id_nr,
            date_deceased,
        ) = r

        name = (full_name or "").strip()
        if not name:
            empty_names += 1

        if dispatched:
            booked_out += 1
            if remove_date:
                bookout_with_date += 1
        else:
            in_fridge += 1

        if paidfor:
            paid += 1

        genders[gender_label(gender)] += 1

        if resp_ut is not None:
            company = customers.get(resp_ut)
            if company:
                undertaker_names.add(company)
            else:
                missing_undertaker += 1
                unresolved_undertaker_ids[int(resp_ut)] += 1

        if place_id is not None:
            place = places.get(place_id)
            if place:
                place_names.add(place)
            else:
                missing_place += 1
                unresolved_place_ids[int(place_id)] += 1

        if agent and str(agent).strip():
            agent_names.add(str(agent).strip())

        if nok_name and str(nok_name).strip():
            nok_count += 1

    cur.execute("SELECT COUNT(*) FROM BodyMovement")
    movements = cur.fetchone()[0]
    cur.execute("SELECT COUNT(*) FROM FuneralRegister WHERE TagID IS NOT NULL")
    funerals = cur.fetchone()[0]

    print(f"\nJoined deceased rows: {len(rows)}")
    print(f"  IN_FRIDGE (Dispatched=False): {in_fridge}")
    print(f"  BOOKED_OUT (Dispatched=True): {booked_out}")
    print(f"  Paid: {paid}")
    print(f"  Empty FullName: {empty_names}")
    print(f"  Gender: {dict(genders)}")
    print(f"  NOK with name: {nok_count}")
    print(f"  Book-outs with RemoveDate: {bookout_with_date} / {booked_out}")
    print(f"  BodyMovement rows: {movements}")
    print(f"  FuneralRegister with TagID: {funerals}")

    print(f"\nLookups to create:")
    print(f"  Undertakers (resolved): {len(undertaker_names)}")
    print(f"  Agents (distinct text): {len(agent_names)}")
    print(f"  Collect places (resolved): {len(place_names)}")
    print(f"  Customers master: {len(customers)}")
    print(f"  CollectPlace master: {len(places)}")

    print(f"\nUnresolved FKs:")
    print(f"  Missing undertaker Customer ID: {missing_undertaker}")
    if unresolved_undertaker_ids:
        print(f"    Top IDs: {unresolved_undertaker_ids.most_common(10)}")
    print(f"  Missing CollectPlace PlaceID: {missing_place}")
    if unresolved_place_ids:
        print(f"    Top IDs: {unresolved_place_ids.most_common(10)}")

    print("\nSample in-fridge TagIDs (no names):")
    cur.execute(
        "SELECT TOP 10 TagID, ShelfNr, RespUndertaker FROM MortuaryRegister WHERE Dispatched=False ORDER BY TagID DESC"
    )
    for row in cur.fetchall():
        ut = customers.get(row[1] if False else row[2], f"#{row[2]}")
        print(f"  Tag {row[0]} shelf={row[1]} undertaker={ut}")

    print("\nDry-run complete — no data written.")
    print("Next: npm run db:wipe-test -- --apply  (after approval)")
    print("Then: implement apply import script.")
    conn.close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
