"""Edit a file without changing its line endings.

    py -3.13 crlf_edit.py <file> <edits.json>

edits.json is a list of [old, new] pairs, written with plain \n line breaks.
Each old text must occur exactly once in the file, or nothing is written.
The file keeps whichever line endings it had (Windows or Unix).

Do not use it on a file that mixes both kinds of line ending
(src/App.tsx and src/player/ProcessSidebar.tsx do, and neither is ours to edit).
"""
import json
import sys

path, edits = sys.argv[1], json.load(open(sys.argv[2], encoding="utf-8"))
raw = open(path, "rb").read()
crlf = b"\r\n" in raw
text = raw.decode("utf-8").replace("\r\n", "\n")
if crlf and "\n" in raw.decode("utf-8").replace("\r\n", ""):
    sys.exit(f"{path} mixes Windows and Unix line endings; edit it another way.")
for old, new in edits:
    n = text.count(old)
    assert n == 1, f"{n} matches for {old[:60]!r}"
    text = text.replace(old, new)
if crlf:
    text = text.replace("\n", "\r\n")
open(path, "wb").write(text.encode("utf-8"))
print(f"edited {path} ({'Windows' if crlf else 'Unix'} line endings kept, {len(edits)} change(s))")
