# -*- coding: utf-8
"""
استيراد بيانات Excel القديمة إلى قاعدة Laravel (SQLite/MySQL).

الاستخدام:
  python scripts/import_legacy_data.py --db database/database.sqlite
  python scripts/import_legacy_data.py --db database/database.sqlite --source "d:\\system mo7asba"
"""
from __future__ import annotations

import argparse
import io
import json
import math
import os
import re
import sqlite3
from datetime import date, datetime
from typing import Any

import msoffcrypto
import openpyxl
from openpyxl.worksheet.worksheet import Worksheet

DEFAULT_SOURCE = r"d:\system mo7asba"
PASSWORD = "MM148200"
FILES = {
    "customers": "عملاء.xlsx",
    "suppliers": "ذمم.xlsx",
    "accounts": "حسابات.xlsx",
    "warehouse": "مخازن.xlsx",
}

SKIP_CUSTOMER_SHEETS = {"sheet1", "sheet2"}
EXPENSE_CATEGORY_MAP = {
    "رواتب": "salary",
    "تامينات": "insurance",
    "تأمينات": "insurance",
    "ايجار": "rent",
    "إيجار": "rent",
    "كهرباء": "utilities",
    "كهربا": "utilities",
    "نقل": "transport",
    "مواصلات": "transport",
    "عمولة": "commission",
    "عموله": "commission",
    "صيانة": "maintenance",
}


def log(msg: str) -> None:
    print(msg, flush=True)


def to_float(v: Any) -> float | None:
    if v is None or v == "":
        return None
    try:
        f = float(v)
        if math.isnan(f) or math.isinf(f):
            return None
        return f
    except (TypeError, ValueError):
        return None


def safe_balance(v: Any) -> float:
    b = to_float(v)
    return 0.0 if b is None else round(b, 2)


def to_date(v: Any) -> str | None:
    if v is None:
        return None
    if isinstance(v, datetime):
        return v.date().isoformat()
    if isinstance(v, date):
        return v.isoformat()
    s = str(v).strip()
    if not s:
        return None
    return s


def decrypt_workbook(path: str, password: str) -> openpyxl.Workbook:
    buf = io.BytesIO()
    with open(path, "rb") as f:
        office = msoffcrypto.OfficeFile(f)
        office.load_key(password=password)
        office.decrypt(buf)
    buf.seek(0)
    return openpyxl.load_workbook(buf, read_only=True, data_only=True)


def cell(ws: Worksheet, row: int, col: int) -> Any:
    return ws.cell(row=row, column=col).value


def normalize_name(name: str) -> str:
    return re.sub(r"\s+", " ", name.strip())


def _is_date_header(v: Any) -> bool:
    if v is None:
        return False
    return "تاريخ" in str(v).strip()


def parse_customers_from_dataframe(df, sheet_name: str) -> list[dict]:
    """Parse first rows of a sheet (pandas) into customer records."""
    import pandas as pd

    region = sheet_name.strip()
    results: list[dict] = []
    seen: set[str] = set()
    if df.empty or len(df) < 4:
        return results

    header_idx = None
    for i in range(min(8, len(df))):
        for c in range(df.shape[1]):
            if _is_date_header(df.iloc[i, c]):
                header_idx = i
                break
        if header_idx is not None:
            break
    if header_idx is None:
        header_idx = 3

    totals_idx = max(0, header_idx - 1)
    names_idx = 0

    for c in range(df.shape[1]):
        if not _is_date_header(df.iloc[header_idx, c]):
            continue

        raw_name = None
        for offset in (3, 2, 4, 1):
            col = c + offset
            if col >= df.shape[1]:
                continue
            val = df.iloc[names_idx, col]
            if val is None or (isinstance(val, float) and pd.isna(val)):
                continue
            if isinstance(val, str) and val.strip():
                raw_name = val
                break

        if raw_name is None:
            continue

        name = normalize_name(str(raw_name))
        if len(name) < 2 or name in seen or name.lower() == "nan":
            continue

        balance = safe_balance(df.iloc[totals_idx, c + 3] if c + 3 < df.shape[1] else None)
        seen.add(name)
        results.append({"name": name, "region": region, "route": None, "balance": balance})

    if results:
        return results

    name = normalize_name(sheet_name)
    bal = safe_balance(df.iloc[0, 3] if df.shape[1] > 3 else None)
    if bal == 0 and df.shape[1] > 2:
        bal = safe_balance((to_float(df.iloc[0, 1]) or 0) - (to_float(df.iloc[0, 2]) or 0))
    results.append({"name": name, "region": region, "route": None, "balance": bal})
    return results


def import_customers(conn: sqlite3.Connection, path: str, password: str) -> dict:
    import pandas as pd

    tmp = _decrypt_to_temp(path, password)
    inserted = updated = 0
    per_sheet: dict[str, int] = {}
    cur = conn.cursor()

    xl = None
    try:
        xl = pd.ExcelFile(tmp)
        for sheet_name in xl.sheet_names:
            if sheet_name.strip().lower() in SKIP_CUSTOMER_SHEETS:
                continue
            df = pd.read_excel(xl, sheet_name=sheet_name, header=None, nrows=10)
            df = df.reindex(columns=range(220))
            customers = parse_customers_from_dataframe(df, sheet_name)
            per_sheet[sheet_name] = len(customers)
            for cust in customers:
                cur.execute("SELECT id, balance FROM customers WHERE name = ?", (cust["name"],))
                row = cur.fetchone()
                if row:
                    cur.execute(
                        """
                        UPDATE customers SET region = COALESCE(?, region),
                        balance = ?, notes = COALESCE(notes, '') || ' | مستورد Excel',
                        updated_at = datetime('now')
                        WHERE id = ?
                        """,
                        (cust["region"], safe_balance(cust["balance"]), row[0]),
                    )
                    updated += 1
                else:
                    cur.execute(
                        """
                        INSERT INTO customers (name, phone, address, region, route, balance, branch_id, notes, is_active, created_at, updated_at)
                        VALUES (?, NULL, NULL, ?, ?, ?, NULL, 'مستورد من عملاء.xlsx', 1, datetime('now'), datetime('now'))
                        """,
                        (
                            cust["name"],
                            cust["region"],
                            cust["route"],
                            safe_balance(cust["balance"]),
                        ),
                    )
                    inserted += 1
    finally:
        if xl is not None:
            xl.close()
        try:
            os.unlink(tmp)
        except OSError:
            pass
    conn.commit()
    return {"inserted": inserted, "updated": updated, "per_sheet": per_sheet}


def import_suppliers(conn: sqlite3.Connection, path: str, password: str, currency_id: int) -> dict:
    wb = decrypt_workbook(path, password)
    inserted = updated = 0
    cur = conn.cursor()

    for sheet_name in wb.sheetnames:
        ws = wb[sheet_name]
        name = normalize_name(sheet_name)
        bal = to_float(cell(ws, 1, 4))
        if bal is None:
            debit = to_float(cell(ws, 1, 2)) or 0
            credit = to_float(cell(ws, 1, 3)) or 0
            bal = debit - credit
        # في Excel: الرصيد السالب = مستحقات للمورد
        balance = round(abs(bal) if bal < 0 else bal, 2)

        cur.execute("SELECT id FROM suppliers WHERE name = ?", (name,))
        row = cur.fetchone()
        if row:
            cur.execute(
                """
                UPDATE suppliers SET balance = ?, notes = COALESCE(notes, '') || ' | مستورد ذمم.xlsx',
                updated_at = datetime('now') WHERE id = ?
                """,
                (balance, row[0]),
            )
            updated += 1
        else:
            cur.execute(
                """
                INSERT INTO suppliers (name, phone, address, balance, currency_id, notes, is_active, created_at, updated_at)
                VALUES (?, NULL, NULL, ?, ?, 'مستورد من ذمم.xlsx', 1, datetime('now'), datetime('now'))
                """,
                (name, balance, currency_id),
            )
            inserted += 1
    wb.close()
    conn.commit()
    return {"inserted": inserted, "updated": updated}


def _decrypt_to_temp(path: str, password: str) -> str:
    import tempfile

    tmp = tempfile.NamedTemporaryFile(suffix=".xlsx", delete=False)
    tmp.close()
    with open(path, "rb") as f:
        office = msoffcrypto.OfficeFile(f)
        office.load_key(password=password)
        with open(tmp.name, "wb") as o:
            office.decrypt(o)
    return tmp.name


def import_warehouse_products(
    conn: sqlite3.Connection, path: str, password: str, warehouse_branch_id: int, category_id: int
) -> dict:
    import pandas as pd

    tmp_path = _decrypt_to_temp(path, password)
    products = 0
    inventory = 0
    cur = conn.cursor()

    try:
        # قراءة صفوف الأصناف والأكواد والكميات فقط (أسرع من 8000+ عمود × 160 صف)
        names_row = pd.read_excel(tmp_path, sheet_name=0, header=None, skiprows=2, nrows=1).iloc[0]
        codes_row = pd.read_excel(tmp_path, sheet_name=0, header=None, skiprows=3, nrows=1).iloc[0]
        qty_row = pd.read_excel(tmp_path, sheet_name=0, header=None, skiprows=7, nrows=1).iloc[0]
        companies_row = pd.read_excel(tmp_path, sheet_name=0, header=None, skiprows=1, nrows=1).iloc[0]

        for start in range(1, len(names_row), 4):
            name = names_row.iloc[start + 1] if start + 1 < len(names_row) else None
            code = codes_row.iloc[start + 1] if start + 1 < len(codes_row) else None
            qty = qty_row.iloc[start + 1] if start + 1 < len(qty_row) else None
            company = companies_row.iloc[start + 1] if start + 1 < len(companies_row) else None

            if pd.isna(name):
                continue
            name = normalize_name(str(name))
            if name in ("الصنف", "Column2", "شركة"):
                continue
            qty_f = to_float(qty)
            if qty_f is None or qty_f <= 0:
                continue

            sku = None if pd.isna(code) else str(code).strip()
            if sku:
                cur.execute("SELECT id FROM products WHERE sku = ? OR barcode = ?", (sku, sku))
            else:
                cur.execute("SELECT id FROM products WHERE name = ?", (name,))
            row = cur.fetchone()

            notes = f"شركة: {company}" if company is not None and not pd.isna(company) else None
            if row:
                product_id = row[0]
            else:
                if not sku:
                    cur.execute("SELECT COUNT(*) FROM products")
                    sku = f"IMP-{cur.fetchone()[0] + 1:05d}"
                cur.execute(
                    """
                    INSERT INTO products (name, name_ar, sku, barcode, category_id, supplier_id, unit,
                    cost_price, selling_price, wholesale_price, image, notes, is_active, created_at, updated_at)
                    VALUES (?, ?, ?, ?, ?, NULL, 'piece', 0, 0, 0, NULL, ?, 1, datetime('now'), datetime('now'))
                    """,
                    (name, name, sku, sku, category_id, notes),
                )
                product_id = cur.lastrowid
                products += 1

            cur.execute(
                "SELECT id FROM inventory WHERE product_id = ? AND branch_id = ?",
                (product_id, warehouse_branch_id),
            )
            inv = cur.fetchone()
            if inv:
                cur.execute(
                    "UPDATE inventory SET quantity_on_hand = ?, last_updated = datetime('now'), updated_at = datetime('now') WHERE id = ?",
                    (qty_f, inv[0]),
                )
            else:
                cur.execute(
                    """
                    INSERT INTO inventory (product_id, branch_id, quantity_on_hand, min_stock_alert, avg_cost, last_updated, created_at, updated_at)
                    VALUES (?, ?, ?, 0, 0, datetime('now'), datetime('now'), datetime('now'))
                    """,
                    (product_id, warehouse_branch_id, qty_f),
                )
                inventory += 1
    finally:
        os.unlink(tmp_path)

    conn.commit()
    return {"products": products, "inventory_rows": inventory}


def map_expense_category(text: str) -> str:
    t = text.strip().lower()
    for key, val in EXPENSE_CATEGORY_MAP.items():
        if key in t:
            return val
    return "other"


def import_expenses(
    conn: sqlite3.Connection, path: str, password: str, branch_id: int, user_id: int, max_rows: int = 3000
) -> dict:
    wb = decrypt_workbook(path, password)
    if "المصاريف" not in wb.sheetnames:
        wb.close()
        return {"inserted": 0, "skipped": "no sheet"}
    ws = wb["المصاريف"]
    inserted = 0
    cur = conn.cursor()
    row_num = 0
    for row in ws.iter_rows(min_row=3, values_only=True):
        row_num += 1
        if row_num > max_rows:
            break
        if not row or len(row) < 6:
            continue
        dt = to_date(row[0])
        supplier = row[1]
        amount = to_float(row[4])
        desc = row[7] if len(row) > 7 else None
        if not dt or amount is None or amount <= 0:
            continue
        cat_source = str(supplier) if supplier else "أخرى"
        category = map_expense_category(cat_source)
        description = f"{cat_source} — {desc}" if desc else str(cat_source)
        cur.execute(
            """
            INSERT INTO expenses (branch_id, category, description, amount, user_id, expense_date, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
            """,
            (branch_id, category, description[:255], amount, user_id, dt),
        )
        inserted += 1
    wb.close()
    conn.commit()
    return {"inserted": inserted}


def import_withdrawals(
    conn: sqlite3.Connection, path: str, password: str, branch_id: int, user_id: int, max_rows: int = 3000
) -> dict:
    wb = decrypt_workbook(path, password)
    if "مسحوبات" not in wb.sheetnames:
        wb.close()
        return {"inserted": 0}
    ws = wb["مسحوبات"]
    inserted = 0
    cur = conn.cursor()
    row_num = 0
    for row in ws.iter_rows(min_row=3, values_only=True):
        row_num += 1
        if row_num > max_rows:
            break
        if not row or len(row) < 4:
            continue
        dt = to_date(row[0])
        person = row[1]
        amount = to_float(row[2])
        desc = row[5] if len(row) > 5 else None
        if not dt or not person or amount is None or amount <= 0:
            continue
        cur.execute(
            """
            INSERT INTO withdrawals (person_name, amount, type, description, branch_id, user_id, withdrawal_date, created_at, updated_at)
            VALUES (?, ?, 'personal', ?, ?, ?, ?, datetime('now'), datetime('now'))
            """,
            (str(person).strip(), amount, str(desc)[:255] if desc else "مسحوبات", branch_id, user_id, dt),
        )
        inserted += 1
    wb.close()
    conn.commit()
    return {"inserted": inserted}


def get_branch_id(conn: sqlite3.Connection, name_part: str) -> int | None:
    cur = conn.cursor()
    cur.execute("SELECT id FROM branches WHERE name LIKE ? LIMIT 1", (f"%{name_part}%",))
    row = cur.fetchone()
    return row[0] if row else None


def get_default_ids(conn: sqlite3.Connection) -> dict:
    cur = conn.cursor()
    cur.execute("SELECT id FROM users ORDER BY id LIMIT 1")
    user = cur.fetchone()
    cur.execute("SELECT id FROM currencies WHERE is_base = 1 LIMIT 1")
    currency = cur.fetchone()
    if not currency:
        cur.execute("SELECT id FROM currencies LIMIT 1")
        currency = cur.fetchone()
    cur.execute("SELECT id FROM product_categories ORDER BY id LIMIT 1")
    category = cur.fetchone()
    warehouse = get_branch_id(conn, "مخزن")
    branch = get_branch_id(conn, "عزبة") or get_branch_id(conn, "خارجي") or warehouse
    return {
        "user_id": user[0] if user else 1,
        "currency_id": currency[0] if currency else 1,
        "category_id": category[0] if category else 1,
        "warehouse_branch_id": warehouse or branch or 1,
        "branch_id": branch or 1,
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--db", required=True, help="Path to SQLite database")
    parser.add_argument("--source", default=DEFAULT_SOURCE)
    parser.add_argument("--password", default=PASSWORD)
    parser.add_argument("--max-expense-rows", type=int, default=3000)
    parser.add_argument("--max-withdrawal-rows", type=int, default=3000)
    parser.add_argument("--skip-warehouse", action="store_true")
    args = parser.parse_args()

    db_path = os.path.abspath(args.db)
    source = args.source
    stats: dict[str, Any] = {}

    conn = sqlite3.connect(db_path)
    try:
        ids = get_default_ids(conn)
        log(f"Using branch_id={ids['branch_id']}, warehouse={ids['warehouse_branch_id']}, user={ids['user_id']}")

        customers_path = os.path.join(source, FILES["customers"])
        suppliers_path = os.path.join(source, FILES["suppliers"])
        accounts_path = os.path.join(source, FILES["accounts"])
        warehouse_path = os.path.join(source, FILES["warehouse"])

        log("Importing customers...")
        stats["customers"] = import_customers(conn, customers_path, args.password)

        log("Importing suppliers...")
        stats["suppliers"] = import_suppliers(conn, suppliers_path, args.password, ids["currency_id"])

        if not args.skip_warehouse:
            log("Importing warehouse products (may take several minutes)...")
            stats["warehouse"] = import_warehouse_products(
                conn, warehouse_path, args.password, ids["warehouse_branch_id"], ids["category_id"]
            )

        log("Importing expenses...")
        stats["expenses"] = import_expenses(
            conn, accounts_path, args.password, ids["branch_id"], ids["user_id"], args.max_expense_rows
        )

        log("Importing withdrawals...")
        stats["withdrawals"] = import_withdrawals(
            conn, accounts_path, args.password, ids["branch_id"], ids["user_id"], args.max_withdrawal_rows
        )

        log("DONE")
        stats_path = os.path.join(os.path.dirname(__file__), "import_stats.json")
        with open(stats_path, "w", encoding="utf-8") as f:
            json.dump(stats, f, ensure_ascii=False, indent=2)
        log(f"Stats written to {stats_path}")
    finally:
        conn.close()


if __name__ == "__main__":
    main()
