"""List tables in the legacy Access database (reads paths/secrets from .env only)."""

from __future__ import annotations

import os
import sys
from pathlib import Path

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
        value = value.strip().strip('"').strip("'")
        env[key.strip()] = value
    return env


def main() -> int:
    env = {**os.environ, **load_env(ENV_PATH)}
    db_path = env.get("ACCESS_DB_PATH", "")
    password = env.get("ACCESS_DB_PASSWORD", "")
    user = env.get("ACCESS_DB_USER", "")

    if not db_path:
        print("ACCESS_DB_PATH is not set in .env", file=sys.stderr)
        return 1
    if not Path(db_path).exists():
        print(f"Database file not found: {db_path}", file=sys.stderr)
        return 1

    try:
        import pyodbc
    except ImportError:
        print("Install pyodbc: pip install pyodbc", file=sys.stderr)
        return 1

    drivers = pyodbc.drivers()
    driver = next(
        (d for d in drivers if "Access Driver" in d and "Text" not in d and "Excel" not in d),
        None,
    )
    if not driver:
        print("No Microsoft Access ODBC driver found.", file=sys.stderr)
        print("Install: Microsoft Access Database Engine 2016 Redistributable", file=sys.stderr)
        return 1

    parts = [
        f"DRIVER={{{driver}}}",
        f"DBQ={db_path}",
    ]
    if password:
        parts.append(f"PWD={password}")
    if user:
        parts.append(f"UID={user}")

    conn_str = ";".join(parts) + ";"

    try:
        conn = pyodbc.connect(conn_str, autocommit=True)
    except pyodbc.Error as exc:
        print(f"Connection failed: {exc}", file=sys.stderr)
        return 1

    cursor = conn.cursor()
    tables: list[str] = []
    for row in cursor.tables(tableType="TABLE"):
        name = row.table_name
        if not name.startswith("MSys") and not name.startswith("~"):
            tables.append(name)

    print(f"Driver: {driver}")
    print(f"File: {db_path}")
    print(f"Tables ({len(tables)}):")
    for name in sorted(tables):
        try:
            cursor.execute(f"SELECT COUNT(*) FROM [{name}]")
            count = cursor.fetchone()[0]
            print(f"  - {name} ({count} rows)")
        except pyodbc.Error:
            print(f"  - {name} (row count unavailable)")

    if "--columns" in sys.argv:
        focus = [a for a in sys.argv if not a.startswith("-") and a != sys.argv[0]]
        targets = focus if focus else ["PolnvList", "OldPHolders", "tblInvoices", "PHFees"]
        print()
        for table in targets:
            if table not in tables:
                continue
            cols = [row.column_name for row in cursor.columns(table=table)]
            print(f"=== {table} ===")
            print(", ".join(cols))

    conn.close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
