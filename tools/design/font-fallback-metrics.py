"""Regenerate the metric-matched fallback faces in foundations/tokens.css.

A brand face declared with `font-display: swap` is drawn with the next family until it
arrives. When that family has other advances and another ascent, every line re-breaks
and moves on arrival. The fallback faces written here are fonts the platform already
has, scaled to the brand face's average advance and given its vertical metrics, so the
swap changes letter shapes and nothing else.

Requires fontTools with brotli (`pip install fonttools brotli`) and the reference
fonts named in REFERENCES, which ship with macOS.

    python3 tools/design/font-fallback-metrics.py           # print the block
    python3 tools/design/font-fallback-metrics.py --write   # replace it in tokens.css

Run `npm run format` after `--write`.
"""

import sys
from pathlib import Path

from fontTools.ttLib import TTCollection, TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parents[2]
FOUNDATIONS = ROOT / "packages/faifo-design/src/foundations"
TOKENS = FOUNDATIONS / "tokens.css"
START = "/* font-fallbacks:start */"
END = "/* font-fallbacks:end */"

# What the fallback is fitted to: the three kinds of text an operational application
# shows, weighted equally. A single English measure overstates the width of Vietnamese
# copy and of labels with capitals and digits by two to three percent.
#
# English uses the letter frequencies of running text, the weighting Capsize and
# fontaine use. Space is the most frequent character of all.
ENGLISH = {
    "a": 0.0668, "b": 0.0122, "c": 0.0228, "d": 0.0348, "e": 0.1039, "f": 0.0182,
    "g": 0.0165, "h": 0.0499, "i": 0.0570, "j": 0.0013, "k": 0.0063, "l": 0.0329,
    "m": 0.0197, "n": 0.0552, "o": 0.0614, "p": 0.0158, "q": 0.0008, "r": 0.0490,
    "s": 0.0518, "t": 0.0741, "u": 0.0226, "v": 0.0080, "w": 0.0193, "x": 0.0012,
    "y": 0.0162, "z": 0.0006, " ": 0.1818,
}  # fmt: skip

VIETNAMESE = (
    "Đơn hàng đã được xác nhận và chuyển sang bộ phận kho để chuẩn bị giao cho khách. "
    "Kế toán kiểm tra điều khoản thanh toán, hạn mức công nợ và hóa đơn trước khi ghi sổ. "
    "Người quản lý có thể xem lịch sử thay đổi, phân quyền cho từng nhân viên và xuất báo "
    "cáo doanh thu theo tháng, theo chi nhánh hoặc theo nhóm sản phẩm."
)

LABELS = (
    "Create order Sales orders Settings Reports Inventory Save Cancel Delete Export "
    "Tạo đơn hàng Khách hàng Sản phẩm Báo cáo Cài đặt Lưu Hủy Xóa "
    "SO-2026-00148 12/02/2026 1.250.000 ₫ 72% 148 91 ready 7 review"
)


def frequencies(text):
    return {char: text.count(char) for char in set(text)}


SAMPLES = [ENGLISH, frequencies(VIETNAMESE), frequencies(LABELS)]

REFERENCES = {
    "Arial": "/System/Library/Fonts/Supplemental/Arial.ttf",
    "Arial Bold": "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
    "Menlo": "/System/Library/Fonts/Menlo.ttc",
}

SANS = FOUNDATIONS / "fonts/PortoFaifoSans[opsz,wght].woff2"
MONO = FOUNDATIONS / "fonts/PortoFaifoMono-Regular.woff2"

# The optical size of body text. The advances do not change between 8 and 16.
BODY_OPTICAL_SIZE = 14

# One entry per fallback face: the brand instance it stands in for, the weights it
# answers, and the platform fonts it draws with. Liberation Sans and Arimo have the
# advances of Arial by design, so they share its adjustment on Linux and ChromeOS.
FACES = [
    {
        "family": "Porto Faifo Sans Fallback",
        "weight": "300 500",
        "brand": lambda: sans_instance(400),
        "reference": "Arial",
        "local": ["Arial", "ArialMT", "Liberation Sans", "Arimo"],
    },
    {
        "family": "Porto Faifo Sans Fallback",
        "weight": "600 900",
        # Semibold and bold share one face; it is fitted halfway between them.
        "brand": lambda: (sans_instance(600), sans_instance(700)),
        "reference": "Arial Bold",
        "local": ["Arial Bold", "Arial-BoldMT", "Liberation Sans Bold", "Arimo Bold"],
    },
    {
        "family": "Porto Faifo Mono Fallback",
        "weight": "400 500",
        "brand": lambda: TTFont(MONO),
        "reference": "Menlo",
        "local": ["Menlo", "Menlo-Regular"],
    },
]


def sans_instance(weight):
    return instantiateVariableFont(TTFont(SANS), {"wght": weight, "opsz": BODY_OPTICAL_SIZE})


def reference(name):
    path = REFERENCES[name]
    return TTCollection(path).fonts[0] if path.endswith(".ttc") else TTFont(path)


def average_advance(font, sample):
    """The advance of one character of `sample` on average, in em."""
    cmap, advances = font.getBestCmap(), font["hmtx"]
    total = sum(sample.values())
    weighted = sum(advances[cmap[ord(char)]][0] * share for char, share in sample.items())
    return weighted / total / font["head"].unitsPerEm


def size_adjust(brands, platform):
    """How much wider the brand face sets text than the platform font, over the samples."""
    fonts = [*brands, platform]
    ratios = []
    for sample in SAMPLES:
        # A platform font without a character draws it with another font; leave it out.
        shared = {
            char: share
            for char, share in sample.items()
            if all(ord(char) in font.getBestCmap() for font in fonts)
        }
        brand = sum(average_advance(font, shared) for font in brands) / len(brands)
        ratios.append(brand / average_advance(platform, shared))
    return sum(ratios) / len(ratios)


def unicode_range(font):
    points = sorted(font.getBestCmap())
    spans, start, previous = [], points[0], points[0]
    for point in points[1:]:
        if point != previous + 1:
            spans.append((start, previous))
            start = point
        previous = point
    spans.append((start, previous))
    return ", ".join(f"U+{a:X}" if a == b else f"U+{a:X}-{b:X}" for a, b in spans)


def percent(value):
    return f"{value * 100:.2f}%"


def face(spec):
    brand = spec["brand"]()
    brands = brand if isinstance(brand, tuple) else (brand,)
    first = brands[0]
    adjust = size_adjust(brands, reference(spec["reference"]))
    em = first["head"].unitsPerEm
    metrics = first["hhea"]
    sources = ", ".join('local("' + name + '")' for name in spec["local"])
    # Overrides are scaled by size-adjust together with the glyphs, so they are divided
    # by it here to land on the brand face's own ascent and descent.
    return "\n".join(
        [
            "@font-face {",
            f'  font-family: "{spec["family"]}";',
            "  font-style: normal;",
            f"  font-weight: {spec['weight']};",
            f"  src: {sources};",
            f"  size-adjust: {percent(adjust)};",
            f"  ascent-override: {percent(metrics.ascent / em / adjust)};",
            f"  descent-override: {percent(-metrics.descent / em / adjust)};",
            f"  line-gap-override: {percent(metrics.lineGap / em / adjust)};",
            f"  unicode-range: {unicode_range(first)};",
            "}",
        ]
    )


def block():
    return "\n\n".join([START, *(face(spec) for spec in FACES), END])


def main():
    generated = block()
    if "--write" not in sys.argv[1:]:
        print(generated)
        return
    source = TOKENS.read_text()
    if START not in source or END not in source:
        raise SystemExit(f"{TOKENS} has no {START} … {END} block to replace")
    before, rest = source.split(START, 1)
    after = rest.split(END, 1)[1]
    TOKENS.write_text(before + generated + after)
    print(f"Wrote {len(FACES)} fallback faces to {TOKENS.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
