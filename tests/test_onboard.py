import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]


class OnboardTest(unittest.TestCase):
    def test_coverage_is_scoped_and_deduplicated(self):
        with tempfile.TemporaryDirectory() as tmp:
            env = dict(os.environ, AGENTVILLE_HOME=str(Path(tmp).resolve() / "test-data"))

            def run(*args):
                return subprocess.run([sys.executable, "-B", *args], cwd=ROOT, env=env,
                                      text=True, capture_output=True, timeout=10)

            def report(uid, job):
                result = run("bridge.py", "report", "--id", uid, "--name", "Example",
                             "--role", "QA", "--job", job, "--task", "Example report",
                             "--status", "working")
                self.assertEqual(result.returncode, 0)

            args = ("onboard.py", "--verify", "setup", "--expect", "first", "second")
            self.assertNotEqual(run(*args).returncode, 0)
            report("first", "setup")
            report("first", "setup")
            report("second", "other")
            partial = run(*args)
            self.assertNotEqual(partial.returncode, 0)
            self.assertIn("1/2", partial.stdout)
            report("second", "setup")
            ready = run(*args, "first")
            self.assertEqual(ready.returncode, 0)
            self.assertEqual(ready.stdout.strip(), "Local reports: 2/2 expected members")
            self.assertNotIn(tmp, ready.stdout + ready.stderr)
            self.assertFalse((Path(tmp) / "test-data" / "reporter.py").exists())

    def test_check_refuses_real_target(self):
        with tempfile.TemporaryDirectory() as tmp:
            result = subprocess.run([sys.executable, "-B", "onboard.py", "--check",
                                     "--codex", tmp], cwd=ROOT, capture_output=True, timeout=5)
            self.assertEqual(result.returncode, 2)
            self.assertFalse((Path(tmp) / "AGENTS.md").exists())
