import unittest
from inequa.solver import solve_linear, solve_absolute

class SolverTests(unittest.TestCase):
    def test_required_examples(self):
        self.assertEqual(solve_linear(3, -2, ">=", 4)["hp"], "[2, ∞)")
        self.assertEqual(solve_absolute(1, -2, "<", 3)["hp"], "(-1, 5)")
        self.assertEqual(solve_absolute(2, 1, ">=", 5)["hp"], "(-∞, -3] ∪ [2, ∞)")
        self.assertEqual(solve_absolute(1, 1, "<", -2)["hp"], "∅")
        self.assertEqual(solve_absolute(1, 1, ">=", -2)["hp"], "ℝ")
        self.assertEqual(solve_linear(-2, 4, ">", 0)["hp"], "(-∞, 2)")

    def test_zero_coefficient(self):
        self.assertEqual(solve_linear(0, 3, ">", 2)["hp"], "ℝ")
        self.assertEqual(solve_linear(0, 3, "<", 2)["hp"], "∅")

    def test_absolute_zero_boundary(self):
        self.assertEqual(solve_absolute(1, 1, "<=", 0)["hp"], "[-1, -1]")
        self.assertEqual(solve_absolute(1, 1, ">", 0)["hp"], "(-∞, -1) ∪ (-1, ∞)")

if __name__ == "__main__":
    unittest.main()
