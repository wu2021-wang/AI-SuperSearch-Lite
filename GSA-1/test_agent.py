import unittest
from agent import plan_queries, normalize_url, deduplicate, build_report

class AgentTests(unittest.TestCase):
    def test_expands_chinese_query(self):
        q = plan_queries("人工智能未来发展")
        self.assertIn("artificial intelligence", q)
        self.assertEqual(q[0], "人工智能未来发展")

    def test_strips_tracking_parameters(self):
        self.assertEqual(
            normalize_url("https://Example.com/a/?utm_source=x&id=2#part"),
            "https://example.com/a?id=2"
        )

    def test_deduplicates_same_url(self):
        rows = [
            {"title":"A title","snippet":"one","url":"https://example.com/a?utm_source=x"},
            {"title":"Different title","snippet":"two","url":"https://example.com/a"}
        ]
        self.assertEqual(len(deduplicate(rows)), 1)

    def test_report_never_claims_verified(self):
        report = build_report("topic", [{"provider":"x","ok":True,"count":1}], [
            {"title":"T","snippet":"S","url":"https://example.org","source":"x","published":None}
        ])
        self.assertEqual(report["results"][0]["verification"], "待核验")

if __name__ == "__main__":
    unittest.main()
