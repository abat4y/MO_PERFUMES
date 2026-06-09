import io, os, tempfile, msoffcrypto, pandas as pd
path = r"d:\system mo7asba\مخازن.xlsx"
buf = io.BytesIO()
with open(path, "rb") as f:
    o = msoffcrypto.OfficeFile(f)
    o.load_key(password="MM148200")
    o.decrypt(buf)
buf.seek(0)
tmp = tempfile.NamedTemporaryFile(suffix=".xlsx", delete=False)
tmp.close()
open(tmp.name, "wb").write(buf.getvalue())
names = pd.read_excel(tmp.name, header=None, skiprows=2, nrows=1).iloc[0]
codes = pd.read_excel(tmp.name, header=None, skiprows=3, nrows=1).iloc[0]
qtys = pd.read_excel(tmp.name, header=None, skiprows=7, nrows=1).iloc[0]
found = 0
with open(os.path.join(os.path.dirname(__file__), "wh_test.txt"), "w", encoding="utf-8") as out:
    for start in range(1, min(len(names), 200), 4):
        n = names.iloc[start + 1] if start + 1 < len(names) else None
        q = qtys.iloc[start + 1] if start + 1 < len(qtys) else None
        if pd.notna(n) and pd.notna(q) and float(q) > 0:
            found += 1
            if found <= 10:
                out.write(f"{start}: {n!r} code={codes.iloc[start+1] if start+1<len(codes) else None} qty={q}\n")
    out.write(f"total={found}\n")
os.unlink(tmp.name)
print("done")
