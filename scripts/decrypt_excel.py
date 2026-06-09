# -*- coding: utf-8
"""Decrypt password-protected xlsx files to storage/imports/decrypted/"""
import io
import os
import sys

import msoffcrypto

SOURCE_DIR = r"d:\system mo7asba"
PASSWORD = "MM148200"
OUT_DIR = os.path.join(os.path.dirname(__file__), "..", "storage", "imports", "decrypted")

FILES = ["عملاء.xlsx", "ذمم.xlsx", "حسابات.xlsx", "مخازن.xlsx"]


def decrypt_one(src_name: str) -> str:
    src = os.path.join(SOURCE_DIR, src_name)
    os.makedirs(OUT_DIR, exist_ok=True)
    out = os.path.join(OUT_DIR, src_name)
    with open(src, "rb") as f:
        office = msoffcrypto.OfficeFile(f)
        office.load_key(password=PASSWORD)
        with open(out, "wb") as o:
            office.decrypt(o)
    return out


def main():
    names = sys.argv[1:] if len(sys.argv) > 1 else FILES
    for name in names:
        path = decrypt_one(name)
        print(path, os.path.getsize(path))


if __name__ == "__main__":
    main()
