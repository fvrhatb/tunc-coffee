"""Create the Tunç Coffee cPanel deployment ZIP without secrets or backups."""
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

root = Path(__file__).resolve().parents[1]
deploy = root / 'deploy'
deploy.mkdir(exist_ok=True)
target = deploy / 'tunc-coffee-cpanel.zip'
files = ['app.js', 'package.json', 'package-lock.json', 'database/schema.sql',
         '.env.example', 'README_CPANEL.md']
for directory in ['client/dist', 'server/dist', 'var/uploads']:
    folder = root / directory
    if directory != 'var/uploads' and not folder.is_dir():
        raise SystemExit(f'Önce derleme yapılmalı: {directory}')
    files.extend(path.relative_to(root).as_posix() for path in sorted(folder.rglob('*')) if path.is_file())
empty = [entry for entry in files if (root / entry).stat().st_size == 0]
if empty:
    raise SystemExit(f'Boş dosyalar var, derlemeyi tamamlayın: {empty}')
license_file = root / 'node_modules/@fontsource/poppins/LICENSE'
if not license_file.is_file():
    raise SystemExit('Poppins lisansı bulunamadı; önce bağımlılıkları kurun.')
with ZipFile(target, 'w', ZIP_DEFLATED, compresslevel=8) as archive:
    for entry in files:
        archive.write(root / entry, entry)
    archive.write(license_file, 'licenses/poppins.txt')
    archive.write(deploy / 'KURULUM.md', 'KURULUM.md')
with ZipFile(target) as archive:
    bad_file = archive.testzip()
    if bad_file:
        raise SystemExit(f'ZIP doğrulanamadı: {bad_file}')
    names = archive.namelist()
    for required in ['app.js', 'package.json', 'package-lock.json', 'client/dist/index.html',
                     'client/dist/qr-table-card-clean.png', 'server/dist/server/index.js', 'KURULUM.md']:
        if required not in names:
            raise SystemExit(f'ZIP içinde gerekli dosya eksik: {required}')
    if any(name == '.env' or name.startswith(('node_modules/', 'private/')) for name in names):
        raise SystemExit('ZIP beklenmeyen gizli dosya veya node_modules içeriyor.')
    if any(not entry.is_dir() and entry.file_size == 0 for entry in archive.infolist()):
        raise SystemExit('ZIP içinde boş dosya var.')
print(f'{target} | {len(names)} dosya | {target.stat().st_size} bayt')
