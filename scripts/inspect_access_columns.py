"""Dump column names (and optional sample) for Access tables listed on the CLI.

Usage:
  py -3 scripts/inspect_access_columns.py MortuaryRegister DeceaseDetails BodyMovement
"""

from __future__ import annotations

import sys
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


def main() -> int:
    env = load_env(ENV_PATH)
    db_path = env.get("ACCESS_DB_PATH", "")
    password = env.get("ACCESS_DB_PASSWORD", "")
    user = env.get("ACCESS_DB_USER", "")
    tables = [a for a in sys.argv[1:] if not a.startswith("-")]
    if not tables:
        tables = [
            "MortuaryRegister",
            "DeceaseDetails",
            "BodyMovement",
            "tblFridgeCheck",
            "DeceasedBarcodes",
            "FuneralRegister",
            "Cremations",
            "CollectPlace",
            "Agents",
            "Customers",
            "tblShelf",
            "tblBodyDispatch",
            "Receiving Register",
        ]

    if not db_path or not Path(db_path).exists():
        print(f"Database not found: {db_path}", file=sys.stderr)
        return 1

    cs = f"DRIVER={{Microsoft Access Driver (*.mdb, *.accdb)}};DBQ={db_path};"
    if password:
        cs += f"PWD={password};"
    if user:
        cs += f"UID={user};"

    try:
        conn = pyodbc.connect(cs)
    except pyodbc.Error:
        cs = f"DRIVER={{Microsoft Access Driver (*.mdb, *.accdb)}};DBQ={db_path};"
        if password:
            cs += f"PWD={password};"
        conn = pyodbc.connect(cs)

    cur = conn.cursor()
    print(f"File: {db_path}\n")

    for table in tables:
        cols = [row.column_name for row in cur.columns(table=table)]
        if not cols:
            print(f"=== {table} === (not found or no columns)\n")
            continue
        print(f"=== {table} ({len(cols)} columns) ===")
        print(", ".join(cols))
        try:
            cur.execute(f"SELECT COUNT(*) FROM [{table}]")
            print(f"rows: {cur.fetchone()[0]}")
        except pyodbc.Error as exc:
            print(f"rows: n/a ({exc})")
        print()

    conn.close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
