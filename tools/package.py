"""Пересборка автономного стенда и, при --local, двух комплектов для показа и сдачи."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import argparse
import re
import shutil
import tempfile

ROOT = Path(__file__).resolve().parents[1]
SHOW = ROOT / "Show"
SUBMISSION = ROOT / "Submission"


def package(name, entries, check):
    target = ROOT / name
    if not check:
        with tempfile.TemporaryDirectory(dir=ROOT) as folder:
            temp = Path(folder) / name
            with ZipFile(temp, "w") as archive:
                for key, path in sorted(entries.items()):
                    archive.writestr(ZipInfo(key), path.read_bytes(), compress_type=ZIP_DEFLATED)
            verify(temp, entries)
            temp.replace(target)
    else:
        verify(target, entries)
    print(f"{name} · {len(entries)} файлов")


def verify(path, entries):
    with ZipFile(path) as archive:
        if sorted(archive.namelist()) != sorted(entries) or archive.testzip() is not None:
            raise ValueError(f"{path.name} — ошибка состава или контрольной суммы")
        for key, src in entries.items():
            raw = archive.read(key)
            current = src.read_bytes()
            if key.endswith((".html", ".js", ".css", ".obj", ".mtl")):
                raw, current = [v.replace(b"\r\n", b"\n") for v in (raw, current)]
            if raw != current:
                raise ValueError(f"{path.name} — устаревший файл {key}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="сверить файлы без изменений")
    parser.add_argument("--local", action="store_true", help="собрать также закрытый комплект с титулами и архив показа")
    args = parser.parse_args()
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    names = ["index.html", "demo.html", *re.findall(r'<(?:script src|link rel="stylesheet" href)="([^"]+)"', html)]
    if not {"app.js", "patrol.js", "kontur.css", "carriage.js"}.issubset(names) or not all(
        re.fullmatch(r"[a-z0-9-]+\.(?:html|css|js)", name) for name in names
    ):
        raise ValueError("Проверьте локальные зависимости в index.html")
    guide = (ROOT / "guide.html").read_text(encoding="utf-8")
    pictures = re.findall(r'<img src="([^"]+)"', guide)
    if not pictures or not all(re.fullmatch(r"guide/[a-z0-9-]+\.jpg", img) for img in pictures):
        raise ValueError("Проверьте иллюстрации руководства")
    if 'href="guide.html"' not in html or 'href="Kontur_Guide.pdf"' not in guide:
        raise ValueError("Не найдена ссылка на инструкцию")
    site = {name: ROOT / name for name in (*names, "guide.html", "Kontur_Guide.pdf", *pictures)}
    package("Kontur_Offline.zip", site, args.check)
    if not args.local:
        return
    local = SHOW / "Site"
    local.mkdir(exist_ok=True)
    for name, src in site.items():
        dest = local / name
        if not args.check:
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(src, dest)
        if dest.read_bytes().replace(b"\r\n", b"\n") != src.read_bytes().replace(b"\r\n", b"\n"):
            raise ValueError(f"Копия стенда устарела — {name}")

    show = {f"Site/{n}": p for n,p in site.items()}
    for stem, formats in [
        ("01_Kontur","pdf"), ("02_Overview","pdf"), ("03_Report","pdf docx"),
        ("04_Service","pdf docx"), ("05_TZ","pdf docx"), ("06_Passport","pdf docx"),
        ("07_Calculations","xlsx"), ("09_Workbook","pdf docx"), ("10_Diary","xlsx")
    ]:
        for ext in formats.split():
            name = f"{stem}.{ext}"
            show[name] = SHOW / name
    for name in ("M01.obj","M01.mtl"):
        show[f"Model/{name}"] = SUBMISSION / name
    package("Kontur_3.zip", show, args.check)
    # В сдаваемом комплекте один текст СРС и по одному титулу в двух форматах.
    submission = {f"Show/Site/{n}": p for n,p in site.items()}
    for name in ["M01.obj","M01.mtl","Report.pdf", *(
        f"Title{suffix}.{ext}" for suffix in ("","_Timoshenko","_Vidman") for ext in ("pdf","docx")
    )]:
        submission[f"Submission/{name}"] = SUBMISSION / name
    for key in "calc camera exp factory log plan rail".split():
        submission[f"Images/{key}.jpg"] = ROOT / "materials" / "figures" / f"{key}.jpg"
    package("Kontur_Submission.zip", submission, args.check)


if __name__ == "__main__":
    main()
