"""Exercise navigation repair on copies in memory, never on published files."""
import re
import unittest
from lab_home import LAB, MARKER, repair


class NavigationTests(unittest.TestCase):
    def test_missing_control_and_repeat(self):
        for lesson in LAB.rglob("*.html"):
            if lesson.stem.lower() == "index":
                continue
            with self.subTest(lesson=lesson.name):
                original = lesson.read_text(encoding="utf-8")
                complete = repair(original)
                self.assertEqual(complete, repair(complete))
                m = MARKER.search(complete)
                end = "</" + m[1] + ">"
                bare = complete[:m.start()] + complete[complete.index(end, m.end()) + len(end):]
                bare = re.sub(r'<style id="eiw-(?:lab-home|mobile-nav|compact)">.*?</style>',
                              "", bare, flags=re.S)
                restored = repair(bare)
                self.assertEqual(len(MARKER.findall(restored)), 1)
                self.assertEqual(restored, repair(restored))

    def test_duplicate_or_unsupported(self):
        for invalid in ['<a id="eiw-return"></a>' * 2,
                        '<head></head><body><script>document.body.innerHTML="test"</script></body>']:
            with self.assertRaises(ValueError):
                repair(invalid)


if __name__ == "__main__":
    unittest.main()
