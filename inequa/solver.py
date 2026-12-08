"""Solver pertidaksamaan linear dan nilai mutlak satu variabel.

Operator yang didukung: <, <=, >, >=.
Himpunan solusi direpresentasikan sebagai daftar interval.
None pada batas bawah/atas berarti -tak hingga/+tak hingga.
"""
from dataclasses import dataclass
from typing import Optional


@dataclass(frozen=True)
class Interval:
    lower: Optional[float] = None
    upper: Optional[float] = None
    lower_closed: bool = False
    upper_closed: bool = False

    def is_empty(self) -> bool:
        if self.lower is None or self.upper is None:
            return False
        if self.lower > self.upper:
            return True
        if self.lower == self.upper:
            return not (self.lower_closed and self.upper_closed)
        return False

    def format(self) -> str:
        if self.is_empty():
            return "∅"
        left = "[" if self.lower is not None and self.lower_closed else "("
        right = "]" if self.upper is not None and self.upper_closed else ")"
        lo = "-∞" if self.lower is None else fmt_num(self.lower)
        hi = "∞" if self.upper is None else fmt_num(self.upper)
        return f"{left}{lo}, {hi}{right}"


def fmt_num(value: float) -> str:
    if abs(value - round(value)) < 1e-10:
        return str(int(round(value)))
    return f"{value:.6g}"


def _all_reals():
    return [Interval()]


def _empty():
    return []


def _normalize(intervals):
    """Gabungkan interval yang tumpang tindih atau bersambung di titik inklusif."""
    items = sorted(
        [i for i in intervals if not i.is_empty()],
        key=lambda i: float("-inf") if i.lower is None else i.lower
    )
    if not items:
        return []
    result = [items[0]]
    for cur in items[1:]:
        prev = result[-1]
        overlap = prev.upper is None or cur.lower is None or cur.lower < prev.upper
        touching_included = (
            prev.upper is not None and cur.lower is not None
            and cur.lower == prev.upper
            and (prev.upper_closed or cur.lower_closed)
        )
        if overlap or touching_included:
            if prev.upper is None or cur.upper is None:
                upper, upper_closed = None, False
            elif cur.upper > prev.upper:
                upper, upper_closed = cur.upper, cur.upper_closed
            elif cur.upper < prev.upper:
                upper, upper_closed = prev.upper, prev.upper_closed
            else:
                upper, upper_closed = prev.upper, prev.upper_closed or cur.upper_closed
            result[-1] = Interval(
                prev.lower, upper, prev.lower_closed, upper_closed
            )
        else:
            result.append(cur)
    return result


def format_solution(intervals):
    intervals = _normalize(intervals)
    if not intervals:
        return "∅"
    if len(intervals) == 1 and intervals[0].lower is None and intervals[0].upper is None:
        return "ℝ"
    return " ∪ ".join(i.format() for i in intervals)


def _linear_interval(a, b, op, c):
    """Selesaikan a*x+b op c dan kembalikan interval serta langkah."""
    if op not in ("<", "<=", ">", ">="):
        raise ValueError("Operator harus salah satu dari <, <=, >, >=.")

    rhs = c - b
    steps = [f"{fmt_num(a)}x + ({fmt_num(b)}) {op} {fmt_num(c)}"]

    if a == 0:
        truth = {
            "<": b < c, "<=": b <= c,
            ">": b > c, ">=": b >= c
        }[op]
        steps.append(f"Karena koefisien x = 0, periksa konstanta: {fmt_num(b)} {op} {fmt_num(c)}.")
        steps.append("Pernyataan benar untuk semua x." if truth else "Pernyataan salah untuk semua x.")
        return (_all_reals() if truth else _empty()), steps

    boundary = rhs / a
    effective_op = op
    if a < 0:
        effective_op = {"<": ">", "<=": ">=", ">": "<", ">=": "<="}[op]
        steps.append(f"Pindahkan konstanta: {fmt_num(a)}x {op} {fmt_num(rhs)}.")
        steps.append("Bagi dengan bilangan negatif, sehingga tanda pertidaksamaan berbalik.")
    else:
        steps.append(f"Pindahkan konstanta: {fmt_num(a)}x {op} {fmt_num(rhs)}.")
        steps.append("Bagi kedua ruas dengan koefisien x.")

    steps.append(f"x {effective_op} {fmt_num(boundary)}")
    if effective_op == "<":
        sol = [Interval(None, boundary, False, False)]
    elif effective_op == "<=":
        sol = [Interval(None, boundary, False, True)]
    elif effective_op == ">":
        sol = [Interval(boundary, None, False, False)]
    else:
        sol = [Interval(boundary, None, True, False)]
    return sol, steps


def solve_linear(a, b, op, c):
    """Hasil untuk pertidaksamaan linear ax+b op c."""
    solution, steps = _linear_interval(float(a), float(b), op, float(c))
    return {
        "type": "linear",
        "expression": f"{fmt_num(float(a))}x + ({fmt_num(float(b))}) {op} {fmt_num(float(c))}",
        "intervals": solution,
        "hp": format_solution(solution),
        "steps": steps,
    }


def solve_absolute(a, b, op, c):
    """Hasil untuk |ax+b| op c dengan dua kasus sesuai ketentuan tugas."""
    a, b, c = float(a), float(b), float(c)
    if op not in ("<", "<=", ">", ">="):
        raise ValueError("Operator harus salah satu dari <, <=, >, >=.")

    expr = f"|{fmt_num(a)}x + ({fmt_num(b)})| {op} {fmt_num(c)}"
    steps = [f"Persamaan awal: {expr}"]
    case_results = []

    # Kasus c negatif ditangani langsung karena |u| selalu >= 0.
    if c < 0:
        steps.append("Nilai mutlak selalu lebih besar atau sama dengan 0.")
        truth_all = op in (">", ">=")
        steps.append(
            "Karena konstanta negatif, pertidaksamaan benar untuk semua bilangan real."
            if truth_all else
            "Nilai mutlak tidak mungkin lebih kecil dari bilangan negatif, sehingga tidak ada solusi."
        )
        solution = _all_reals() if truth_all else _empty()
        return {
            "type": "absolute", "expression": expr, "intervals": solution,
            "hp": format_solution(solution), "steps": steps,
            "cases": ["Kasus khusus: c < 0"]
        }

    # Dua kasus yang diwajibkan tugas:
    # |u| <(=) c  <=> u <(=) c DAN -u <(=) c
    # |u| >(=) c  <=> u >(=) c ATAU -u >(=) c
    if op in ("<", "<="):
        op1 = op
        op2 = op
        relation = "irisan"
    else:
        op1 = op
        op2 = op
        relation = "gabungan"

    steps.append("Kasus 1: ax + b " + op1 + " c.")
    case1, st1 = _linear_interval(a, b, op1, c)
    steps.extend(st1[1:])
    steps.append("Kasus 2: -(ax + b) " + op2 + " c.")
    # -ax-b op c
    case2, st2 = _linear_interval(-a, -b, op2, c)
    steps.extend(st2[1:])

    if relation == "irisan":
        solution = _intersect_sets(case1, case2)
        steps.append("Gabungkan kedua kasus dengan irisan karena keduanya harus terpenuhi.")
    else:
        solution = _normalize(case1 + case2)
        steps.append("Gabungkan kedua kasus dengan gabungan karena salah satu kasus cukup terpenuhi.")

    # Kasus batas c=0 tetap benar dengan formulasi dua kasus di atas.
    steps.append("Hasil akhir: " + format_solution(solution))
    case_results = [case1, case2]
    return {
        "type": "absolute", "expression": expr, "intervals": solution,
        "hp": format_solution(solution), "steps": steps,
        "cases": [format_solution(case1), format_solution(case2)],
        "combination": relation
    }


def _intersect_two(x, y):
    # Batas bawah maksimum
    if x.lower is None:
        lo, lo_closed = y.lower, y.lower_closed
    elif y.lower is None:
        lo, lo_closed = x.lower, x.lower_closed
    elif x.lower > y.lower:
        lo, lo_closed = x.lower, x.lower_closed
    elif y.lower > x.lower:
        lo, lo_closed = y.lower, y.lower_closed
    else:
        lo, lo_closed = x.lower, x.lower_closed and y.lower_closed

    # Batas atas minimum
    if x.upper is None:
        hi, hi_closed = y.upper, y.upper_closed
    elif y.upper is None:
        hi, hi_closed = x.upper, x.upper_closed
    elif x.upper < y.upper:
        hi, hi_closed = x.upper, x.upper_closed
    elif y.upper < x.upper:
        hi, hi_closed = y.upper, y.upper_closed
    else:
        hi, hi_closed = x.upper, x.upper_closed and y.upper_closed

    candidate = Interval(lo, hi, lo_closed, hi_closed)
    return [] if candidate.is_empty() else [candidate]


def _intersect_sets(xs, ys):
    out = []
    for x in xs:
        for y in ys:
            out.extend(_intersect_two(x, y))
    return _normalize(out)
