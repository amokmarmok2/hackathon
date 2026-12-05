"""Серверная генерация структурированного PDF-отчета ESG (чистый Python PDF 1.4)."""
from datetime import datetime, timezone

_CYR_MAP = {
    "а": "a", "б": "b", "в": "v", "г": "g", "д": "d", "е": "e", "ё": "yo", "ж": "zh",
    "з": "z", "и": "i", "й": "y", "к": "k", "л": "l", "м": "m", "н": "n", "о": "o",
    "п": "p", "р": "r", "с": "s", "т": "t", "у": "u", "ф": "f", "х": "kh", "ц": "ts",
    "ч": "ch", "ш": "sh", "щ": "shch", "ъ": "", "ы": "y", "ь": "", "э": "e", "ю": "yu", "я": "ya",
    "А": "A", "Б": "B", "В": "V", "Г": "G", "Д": "D", "Е": "E", "Ё": "Yo", "Ж": "Zh",
    "З": "Z", "И": "I", "Й": "Y", "К": "K", "Л": "L", "М": "M", "Н": "N", "О": "O",
    "П": "P", "Р": "R", "С": "S", "Т": "T", "У": "U", "Ф": "F", "Х": "Kh", "Ц": "Ts",
    "Ч": "Ch", "Ш": "Sh", "Щ": "Shch", "Ъ": "", "Ы": "Y", "Ь": "", "Э": "E", "Ю": "Yu", "Я": "Ya",
    "₸": "KZT", "—": "-", "–": "-", "·": "|", "«": '"', "»": '"',
}


def _pdf_safe(text: str) -> str:
    out = "".join(_CYR_MAP.get(ch, ch) for ch in str(text))
    out = out.encode("ascii", "replace").decode("ascii")
    return out.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")


def build_esg_pdf(report: dict, filters: dict) -> bytes:
    """Генерирует валидный многострочный PDF-документ с шапкой, фильтрами, методикой и кейсами."""
    lines: list[tuple[int, str]] = []
    now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")

    lines.append((15, "EcoVolunteers | Verified ESG Cleanup Report"))
    lines.append((10, f"Generated at: {now_str}"))
    lines.append(
        (
            10,
            f"Filters: date_from={filters.get('date_from') or 'all'}, "
            f"date_to={filters.get('date_to') or 'all'}, "
            f"district={filters.get('district') or 'all'}, "
            f"project={filters.get('project_name') or 'all'}",
        )
    )
    lines.append((10, "-" * 86))
    lines.append((12, "Verified Summary Metrics (status = completed only):"))
    lines.append((10, f"  Completed cleanups: {report['completed_count']}"))
    lines.append((10, f"  Confirmed volunteer hours: {report['verified_hours']} h"))
    lines.append((10, f"  Actual measured weight: {report['actual_weight_kg'] if report['actual_weight_kg'] is not None else 'not measured'}"))
    lines.append((10, f"  Actual measured volume: {report['actual_volume_m3'] if report['actual_volume_m3'] is not None else 'not measured'}"))
    lines.append((10, f"  Verified payouts: {report['total_payouts']} KZT"))
    lines.append((10, "-" * 86))
    lines.append((11, "Methodology:"))
    lines.append((9, "  Only tasks in 'completed' state (after GPS <= 50m, Before/After photos,"))
    lines.append((9, "  and coordinator carrier pickup confirmation) are included. Estimates never"))
    lines.append((9, "  replace actual weight/volume measurements."))
    lines.append((10, "-" * 86))
    lines.append((12, "Verified Cases:"))

    for c in report["verified_cases"][:25]:
        actual_w = f"{c['actual_weight_kg']} kg" if c["actual_weight_kg"] is not None else "not measured"
        actual_v = f"{c['actual_volume_m3']} m3" if c["actual_volume_m3"] is not None else "not measured"
        lines.append(
            (
                9,
                f"#{c['id']} | {c['district']} | {c['coordinates']} | "
                f"Actual: {actual_w}, {actual_v} | Completed: {(c['completed_at'] or '')[:19]}",
            )
        )

    if not report["verified_cases"]:
        lines.append((10, "  No completed cleanups match the selected filters."))

    stream_cmds = ["BT"]
    y = 790
    for font_size, text in lines:
        if y < 50:
            break
        stream_cmds.append(f"/F1 {font_size} Tf")
        stream_cmds.append(f"1 0 0 1 40 {y} Tm")
        stream_cmds.append(f"({_pdf_safe(text)}) Tj")
        y -= font_size + 6
    stream_cmds.append("ET")
    stream_bytes = "\n".join(stream_cmds).encode("ascii")

    objects = [
        b"1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n",
        b"2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n",
        b"3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n",
        f"4 0 obj << /Length {len(stream_bytes)} >> stream\n".encode("ascii") + stream_bytes + b"\nendstream endobj\n",
        b"5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n",
    ]

    pdf = bytearray(b"%PDF-1.4\n")
    offsets = []
    for obj in objects:
        offsets.append(len(pdf))
        pdf.extend(obj)

    xref_pos = len(pdf)
    pdf.extend(f"xref\n0 {len(objects) + 1}\n0000000000 65535 f \n".encode("ascii"))
    for off in offsets:
        pdf.extend(f"{off:010d} 00000 n \n".encode("ascii"))
    pdf.extend(
        f"trailer << /Size {len(objects) + 1} /Root 1 0 R >>\nstartxref\n{xref_pos}\n%%EOF\n".encode("ascii")
    )
    return bytes(pdf)

