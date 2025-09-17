# ========== Membership Functions ==========

def triangular(a, b, c):
    def mf(x):
        if x <= a or x >= c:
            return 0.0
        elif x == b:
            return 1.0
        elif a < x < b:
            return (x - a) / (b - a)
        else:
            return (c - x) / (c - b)
    return mf

def trapezoid(a, b, c, d):
    def mf(x):
        if x <= a or x >= d:
            return 0.0
        elif b <= x <= c:
            return 1.0
        elif a < x < b:
            return (x - a) / (b - a)
        else:
            return (d - x) / (d - c)
    return mf

# ========== Input Memberships ==========

vehicle_count_range = { "min": 0, "max": 100 }

vehicle_count_mfs = {
    "very_low": trapezoid(-10, 0, 5, 10),
    "low": triangular(8, 15, 25),
    "medium": triangular(20, 40, 60),
    "high": triangular(50, 70, 85),
    "very_high": trapezoid(80, 90, 100, 120),
}

# ========== Output Memberships ==========

green_duration_range = { "min": 5, "max": 30 }  # in seconds

output_mfs = {
    "very_short": trapezoid(0, 0, 4, 6),
    "short": triangular(5, 10, 15),
    "medium": triangular(12, 18, 24),
    "long": triangular(20, 25, 30),
    "very_long": trapezoid(28, 30, 35, 40),
}

# ========== Rule Base ==========

rules = [
    { "v": "very_low", "out": "very_short" },
    { "v": "low", "out": "short" },
    { "v": "medium", "out": "medium" },
    { "v": "high", "out": "long" },
    { "v": "very_high", "out": "very_long" },
]

# ========== Fuzzification ==========

def fuzzify_input(vehicle_count):
    values = {}
    for label, mf in vehicle_count_mfs.items():
        values[label] = mf(vehicle_count)
    return values

# ========== Rule Evaluation ==========

def evaluate_rules(v_vals):
    output_activations = {}
    for rule in rules:
        firing_strength = v_vals.get(rule["v"], 0.0)
        output_label = rule["out"]
        if output_label in output_activations:
            output_activations[output_label] = max(output_activations[output_label], firing_strength)
        else:
            output_activations[output_label] = firing_strength
    return output_activations

# ========== Defuzzification (Centroid) ==========

def defuzzify(aggregated, sample_step=0.5):
    y_min = green_duration_range["min"]
    y_max = green_duration_range["max"]
    numerator = 0.0
    denominator = 0.0

    y = y_min
    while y <= y_max:
        mu_y = 0.0
        for label, alpha in aggregated.items():
            mf_value = output_mfs[label](y)
            mu_y = max(mu_y, min(alpha, mf_value))  # Mamdani inference
        numerator += y * mu_y
        denominator += mu_y
        y += sample_step

    if denominator == 0.0:
        return (y_min + y_max) / 2
    return numerator / denominator

# ========== API ==========

def compute_green_duration(vehicle_count):
    v_vals = fuzzify_input(vehicle_count)
    aggregated = evaluate_rules(v_vals)
    duration = defuzzify(aggregated, sample_step=0.5)
    return duration
