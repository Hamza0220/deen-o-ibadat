"""
Builds data/mushaf/indopak-13-taj.json from two Quranic Universal Library (QUL) files:

  1. Mushaf layout "Indopak 13 lines layout (Taj company)", SQLite (pages table)
  2. Quran script "Indopak Nastaleeq script - Word by Word", SQLite (words table)

The output holds only page/line positions as word locations ("surah:ayah:word")
and the number of words in each ayah. It holds NO Quran text: the app takes the
text from the Quran Foundation API at runtime and places it on these lines.

Usage (the SQLite files stay outside the repository):
  python -I scripts/build-qul-layout.py <layout.db> <words.db> data/mushaf/indopak-13-taj.json
"""

import json
import sqlite3
import sys


def main(layout_path: str, words_path: str, out_path: str) -> None:
    layout = sqlite3.connect(layout_path)
    words = sqlite3.connect(words_path)

    name, pages, lines_per_page, font = layout.execute(
        "select name, number_of_pages, lines_per_page, font_name from info"
    ).fetchone()

    # Word id -> "surah:ayah:word", and the word count of every ayah (the text column is not read).
    location = {}
    verse_words: dict[str, list[int]] = {}
    for word_id, surah, ayah, word in words.execute("select id, surah, ayah, word from words order by id"):
        location[word_id] = f"{surah}:{ayah}:{word}"
        counts = verse_words.setdefault(str(surah), [])
        while len(counts) < ayah:
            counts.append(0)
        counts[ayah - 1] = max(counts[ayah - 1], word)

    page_lines: list[list[list]] = [[] for _ in range(pages)]
    rows = layout.execute(
        "select page_number, line_number, line_type, is_centered, first_word_id, last_word_id, surah_number "
        "from pages order by page_number, line_number"
    )
    for page, line, kind, centered, first, last, surah in rows:
        centered = 1 if centered else 0
        if kind == "surah_name":
            entry = ["n", line, centered, int(surah)]
        elif kind == "basmallah":
            entry = ["b", line, centered]
        elif kind == "ayah":
            entry = ["a", line, centered, location[int(first)], location[int(last)]]
        else:
            raise ValueError(f"Unknown line type {kind!r} on page {page} line {line}")
        page_lines[page - 1].append(entry)

    out = {
        "name": name,
        "source": "Quranic Universal Library (qul.tarteel.ai): Indopak 13 lines layout (Taj company)",
        "font": font,
        "pages": pages,
        "lines": lines_per_page,
        # Each line: ["n", line, centered, surah] | ["b", line, centered] | ["a", line, centered, from, to]
        "pageLines": page_lines,
        # QUL word count (with the ayah-end marker) of each ayah, by surah
        "verseWords": verse_words,
    }
    with open(out_path, "w", encoding="utf-8", newline="\n") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
        f.write("\n")
    print(f"{name}: {pages} pages, {sum(len(p) for p in page_lines)} lines -> {out_path}")


if __name__ == "__main__":
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2], sys.argv[3])
