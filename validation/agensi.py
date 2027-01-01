"""Validate the specific three-file candidate against Agensi's public ZIP limits."""
from pathlib import Path
from stat import S_ISLNK
from sys import argv
from zipfile import ZipFile

if not __debug__:
    raise SystemExit("Run without Python optimization to enable ZIP validation")

archive = Path(argv[1])
base = "skills/licensecheck-audit/"
expected = {"LICENSE", base + "SKILL.md", base + "scripts/compare.mjs"}
assert archive.stat().st_size <= 5_000_000
with ZipFile(archive) as z:
    assert len(z.infolist()) <= 100
    assert sum(f.file_size for f in z.infolist()) <= 5_000_000
    assert len(set(z.namelist())) == len(z.namelist())
    assert {f.filename for f in z.infolist() if not f.is_dir()} == expected
    for f in z.infolist():
        name = f.filename
        assert not S_ISLNK(f.external_attr >> 16)
        if f.is_dir():
            assert name in {"skills/", base, base + "scripts/"}
            continue
        data = z.read(f)
        assert data == Path(name).read_bytes()
        text = data.decode("utf-8")
        assert "\0" not in text
        if name.endswith("SKILL.md"):
            start, header, content = text.split("---", 2)
            assert not start and content.strip()
            assert header.strip().startswith("name: licensecheck-audit\ndescription: ")
        print(name, len(data))
    assert z.testzip() is None
print("One skill, three matching text files, ZIP checks passed")
