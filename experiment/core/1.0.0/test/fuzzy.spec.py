import sys
import os

# Add parent directory to sys.path to allow import
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from fuzzy import triangular, trapezoid, compute_green_duration

# ========= Helper assertion functions =========

def assert_equal(actual, expected, message):
    if actual != expected:
        print(f"FAIL: {message} — Expected: {expected}, Got: {actual}")
    else:
        print(f"PASS: {message}")

def assert_close(actual, expected, tol=0.001, message=""):
    if abs(actual - expected) > tol:
        print(f"FAIL: {message} — Expected approximately: {expected}, Got: {actual}")
    else:
        print(f"PASS: {message}")

def assert_between(value, low, high, message):
    if value < low or value > high:
        print(f"FAIL: {message} — Expected between {low} and {high}, Got: {value}")
    else:
        print(f"PASS: {message}")

# ========= Membership Function Tests =========

def test_triangular():
    mf = triangular(0, 5, 10)
    assert_equal(mf(0), 0, "triangular: x=0 (outside)")
    assert_equal(mf(5), 1, "triangular: x=5 (peak)")
    assert_close(mf(2.5), 0.5, message="triangular: x=2.5 (rising edge)")
    assert_close(mf(7.5), 0.5, message="triangular: x=7.5 (falling edge)")
    assert_equal(mf(10), 0, "triangular: x=10 (outside)")
    assert_equal(mf(-1), 0, "triangular: x=-1 (outside range)")

def test_trapezoid():
    mf = trapezoid(0, 5, 10, 15)
    assert_equal(mf(0), 0, "trapezoid: x=0 (outside)")
    assert_equal(mf(5), 1, "trapezoid: x=5 (start plateau)")
    assert_equal(mf(10), 1, "trapezoid: x=10 (end plateau)")
    assert_equal(mf(15), 0, "trapezoid: x=15 (outside)")
    assert_close(mf(2.5), 0.5, message="trapezoid: x=2.5 (rising edge)")
    assert_close(mf(12.5), 0.5, message="trapezoid: x=12.5 (falling edge)")

# ========= Fuzzy System Output Tests =========

def test_very_low_input():
    duration = compute_green_duration(2)
    assert_between(duration, 5, 8, "Very low input should produce very short green time")

def test_low_input():
    duration = compute_green_duration(15)
    assert_between(duration, 5, 15, "Low input should produce short green time")

def test_medium_input():
    duration = compute_green_duration(40)
    assert_between(duration, 12, 24, "Medium input should produce medium green time")

def test_high_input():
    duration = compute_green_duration(70)
    assert_between(duration, 20, 30, "High input should produce long green time")

def test_very_high_input():
    duration = compute_green_duration(95)
    assert_between(duration, 28, 35, "Very high input should produce very long green time")

def test_out_of_range_input():
    duration = compute_green_duration(-999)
    # Expect average between min and max (5 and 30) = 17.5
    assert_close(duration, 17.5, tol=0.1, message="Out-of-range input returns average duration")

def test_overlap_input():
    duration = compute_green_duration(25)  # overlaps between low and medium
    assert_between(duration, 10, 20, "Overlap input returns blended green duration")

# ========= Run all tests =========

def run_all_tests():
    print("=== Membership Function Tests ===")
    test_triangular()
    test_trapezoid()
    
    print("\n=== Fuzzy System Output Tests ===")
    test_very_low_input()
    test_low_input()
    test_medium_input()
    test_high_input()
    test_very_high_input()
    test_out_of_range_input()
    test_overlap_input()

if __name__ == "__main__":
    run_all_tests()
