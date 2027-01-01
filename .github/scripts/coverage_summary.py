"""Coverage, as a Markdown table for the GitHub job summary.

Reads JaCoCo XML reports (backend modules) and Vitest json-summary (frontend), whatever it is
given, and prints one row per report: lines and branches covered. Report only, no threshold.

    python3 coverage_summary.py jacoco:<name>=<path/jacoco.xml> ... vitest:<name>=<path/coverage-summary.json>
"""
import json
import sys
import xml.etree.ElementTree as ET


def pct(covered: int, total: int) -> str:
    return "n/a" if total == 0 else f"{100 * covered / total:.1f} %"


def jacoco(path: str) -> tuple[str, str]:
    root = ET.parse(path).getroot()
    counters = {c.get("type"): c for c in root.findall("counter")}

    def of(kind: str) -> str:
        c = counters.get(kind)
        if c is None:
            return "n/a"
        covered, missed = int(c.get("covered")), int(c.get("missed"))
        return pct(covered, covered + missed)

    return of("LINE"), of("BRANCH")


def vitest(path: str) -> tuple[str, str]:
    total = json.load(open(path))["total"]
    return (pct(total["lines"]["covered"], total["lines"]["total"]),
            pct(total["branches"]["covered"], total["branches"]["total"]))


def main(args: list[str]) -> None:
    rows = []
    for arg in args:
        kind, _, rest = arg.partition(":")
        name, _, path = rest.partition("=")
        try:
            lines, branches = jacoco(path) if kind == "jacoco" else vitest(path)
        except (OSError, ET.ParseError, KeyError, ValueError) as e:
            lines, branches = ("no tests", "") if isinstance(e, OSError) else ("unreadable", type(e).__name__)
        rows.append(f"| {name} | {lines} | {branches} |")
    print("| Module | Lines | Branches |")
    print("|---|---|---|")
    print("\n".join(rows))


if __name__ == "__main__":
    main(sys.argv[1:])
