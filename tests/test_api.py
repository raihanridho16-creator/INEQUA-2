import unittest
from app import app

class ApiTests(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()

    def test_health(self):
        response = self.client.get("/api/health")
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.get_json()["success"])

    def test_linear_endpoint(self):
        response = self.client.post("/api/solve/linear", json={
            "a": 3, "b": -2, "operator": ">=", "c": 4
        })
        body = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertTrue(body["success"])
        self.assertEqual(body["result"]["hp"], "[2, ∞)")
        self.assertEqual(body["result"]["intervals"][0]["lower"], 2.0)

    def test_absolute_endpoint(self):
        response = self.client.post("/api/solve/absolute", json={
            "a": 1, "b": -2, "operator": "<", "c": 3
        })
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json()["result"]["hp"], "(-1, 5)")

    def test_invalid_operator(self):
        response = self.client.post("/api/solve/linear", json={
            "a": 1, "b": 0, "operator": "=", "c": 2
        })
        self.assertEqual(response.status_code, 400)
        self.assertFalse(response.get_json()["success"])

    def test_missing_input(self):
        response = self.client.post("/api/solve/linear", json={
            "a": 1, "operator": ">", "c": 2
        })
        self.assertEqual(response.status_code, 400)

if __name__ == "__main__":
    unittest.main()
