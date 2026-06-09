# -*- coding: utf-8 -*-
import io
import os
import sys

import msoffcrypto
import openpyxl

SOURCE_DIR = r"d:\system mo7asba"
PASSWORD = "MM148200"

FILES = [
    "عملاء.xlsx",
    "ذمم.xlsx",
    "حسابات.xlsx",
    "مخازن.xlsx",
]


def load_workbook(path: str):
    decrypted = io.BytesIO()
    with open(path, "rb") as f:
        office_file = msoffcrypto.OfficeFile(f)
        office_file.load_key(password=PASSWORD)
        office_file.decrypt(decrypted)
    decrypted.seek(0)
    return openpyxl.load_workbook(decrypted, read_only=True, data_only=True)


def main():
    out_path = os.path.join(os.path.dirname(__file__), "inspect_output.txt")
    out = open(out_path, "w", encoding="utf-8")

    def log(*args, **kwargs):
        print(*args, **kwargs, file=out)

    for name in FILES:
        path = os.path.join(SOURCE_DIR, name)
        log("\n" + "=" * 60)
        log(name)
        log("exists:", os.path.exists(path), "size:", os.path.getsize(path) if os.path.exists(path) else 0)
        if not os.path.exists(path):
            continue
        try:
            wb = load_workbook(path)
        except Exception as e:
            log("ERROR:", e)
            continue
        log("sheets:", wb.sheetnames)
        for sheet_name in wb.sheetnames[:12]:
            ws = wb[sheet_name]
            log(f"\n  -- Sheet: {sheet_name} (max_row={ws.max_row}, max_col={ws.max_column})")
            for i, row in enumerate(ws.iter_rows(max_row=8, values_only=True)):
                log(f"    row{i+1}:", row[:25] if row else row)
        wb.close()

    out.close()
    print("Wrote", out_path)


if __name__ == "__main__":
    main()
