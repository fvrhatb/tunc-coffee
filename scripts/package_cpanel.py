"""Paket kökü doğrudan Passenger application root dizinine açılır."""
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

root = Path(__file__).resolve().parents[1]
entries = ["app.js", "package.json", "package-lock.json", "database/schema.sql", "README_CPANEL.md"]
for directory in ["client/dist", "server/dist"]:
    files = sorted(path.relative_to(root).as_posix() for path in (root / directory).rglob("*") if path.is_file())
    if not files:
        raise SystemExit("Önce npm run build çalıştırın: " + directory)
    entries.extend(files)

target = root / "butik-qr-cpanel.zip"
with ZipFile(target, "w", compression=ZIP_DEFLATED) as archive:
    for entry in entries:
        archive.write(root / entry, entry)
    archive.write(root / "node_modules" / "@fontsource" / "poppins" / "LICENSE", "licenses/poppins.txt")
print(target)
