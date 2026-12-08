"""Backend web INEQUA: frontend + API kalkulator."""
from math import isfinite
import os
from flask import Flask, jsonify, request, render_template
from inequa.solver import solve_linear, solve_absolute, Interval

app = Flask(__name__)
OPERATORS = {"<", "<=", ">", ">="}

def interval_to_dict(interval: Interval):
    return {
        "lower": interval.lower,
        "upper": interval.upper,
        "lower_closed": interval.lower_closed,
        "upper_closed": interval.upper_closed,
        "notation": interval.format(),
    }

def json_result(result):
    output = dict(result)
    output["intervals"] = [interval_to_dict(i) for i in result["intervals"]]
    return output

def read_number(data, key):
    if key not in data:
        raise ValueError(f"Input '{key}' wajib diisi.")
    value = data[key]
    if isinstance(value, bool):
        raise ValueError(f"Input '{key}' harus berupa angka.")
    try:
        number = float(value)
    except (TypeError, ValueError):
        raise ValueError(f"Input '{key}' harus berupa angka.")
    if not isfinite(number):
        raise ValueError(f"Input '{key}' harus berupa angka yang valid.")
    return number

@app.get("/")
def home():
    return render_template("index.html")

@app.get("/api/health")
def health():
    return jsonify({"success": True, "message": "INEQUA API aktif."})

@app.post("/api/solve/linear")
def solve_linear_api():
    return solve_request("linear")

@app.post("/api/solve/absolute")
def solve_absolute_api():
    return solve_request("absolute")

@app.post("/api/solve")
def solve_api():
    data = request.get_json(silent=True) or {}
    kind = data.get("type") if isinstance(data, dict) else None
    if kind not in ("linear", "absolute"):
        return jsonify({"success": False, "error": "Field 'type' harus berisi 'linear' atau 'absolute'."}), 400
    return solve_request(kind, data)

def solve_request(kind, supplied_data=None):
    data = supplied_data if supplied_data is not None else (request.get_json(silent=True) or {})
    if not isinstance(data, dict):
        return jsonify({"success": False, "error": "Body harus berupa JSON object."}), 400
    try:
        a = read_number(data, "a")
        b = read_number(data, "b")
        c = read_number(data, "c")
        op = data.get("operator")
        if op not in OPERATORS:
            raise ValueError("Operator harus salah satu dari <, <=, >, >=.")
        result = solve_linear(a, b, op, c) if kind == "linear" else solve_absolute(a, b, op, c)
        return jsonify({"success": True, "result": json_result(result)})
    except ValueError as error:
        return jsonify({"success": False, "error": str(error)}), 400

if __name__ == "__main__":
    # Untuk lokal maupun hosting: jangan aktifkan Werkzeug reloader di production.
    app.run(
        host="0.0.0.0",
        port=int(os.environ.get("PORT", 5000)),
        debug=False,
        use_reloader=False,
    )
