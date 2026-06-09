# -*- coding: utf-8
import io
import os
import msoffcrypto
import openpyxl

SOURCE = r"d:\system mo7asba\مخازن.xlsx"
PASSWORD = "MM148200"
OUT = os.path.join(os.path.dirname(__file__), "makhzan_sample.txt")
MAX_COL = 120


def load_wb(path):
    buf = io.BytesIO()
    with open(path, "rb") as f:
        o = msoffcrypto.OfficeFile(f)
        o.load_key(password=PASSWORD)
        o.decrypt(buf)
    buf.seek(0)
    return openpyxl.load_workbook(buf, read_only=True, data_only=True)


def main():
    wb = load_wb(SOURCE)
    ws = wb["مخزن مجمع"]
    with open(OUT, "w", encoding="utf-8") as out:
        for r in range(1, 16):
            cells = []
            for row in ws.iter_rows(min_row=r, max_row=r, min_col=1, max_col=MAX_COL, values_only=True):
                for i, v in enumerate(row, 1):
                    if v is not None and str(v).strip():
                        cells.append(f"[{i}]={v!r}")
            if cells:
                out.write(f"R{r}: " + " | ".join(cells[:40]) + "\n")

        out.write("\n--- products every 4 cols (first 30 blocks) ---\n")
        for block, start_col in enumerate(range(1, MAX_COL, 4), 1):
            if block > 30:
                break
            rows = {}
            for r in range(2, 10):
                for row in ws.iter_rows(min_row=r, max_row=r, min_col=start_col, max_col=start_col + 3, values_only=True):
                    rows[r] = list(row)
            name = rows.get(3, [None, None])[1] if 3 in rows else None
            code = rows.get(4, [None, None])[1] if 4 in rows else None
            opening = rows.get(6, [None, None])[1] if 6 in rows else None
            total = rows.get(8, [None, None])[1] if 8 in rows else None
            if name:
                out.write(f"block{block}@{start_col}: name={name!r} code={code!r} open={opening!r} total={total!r}\n")
    wb.close()
    print("ok", OUT)


if __name__ == "__main__":
    main()
