"""Synthetic fixtures only. Never read or modify a real project's instructions."""
from concurrent.futures import ThreadPoolExecutor
from contextlib import redirect_stderr, redirect_stdout
from io import StringIO
import json
import os
from pathlib import Path
import shlex
import stat
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import bridge


class BridgeTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.base = Path(temp.name)
        self.project = self.base / "中文 project"
        self.project.mkdir()
        self.doc = self.project / "AGENTS.md"
        self.store = self.base / "private"
        env = patch.dict(os.environ, AGENTVILLE_HOME=str(self.store))
        env.start()
        self.addCleanup(env.stop)

    def emit(self, **values):
        args = dict(id="demo-1", name="Demo", role="QA", status="working", task="Check")
        return bridge.report(**dict(args, **values))

    def test_report(self):
        path = self.store / "events.jsonl"
        self.assertEqual(path, bridge.events_path())
        first = self.emit(manager="ceo")
        second = self.emit(status="done", rest="gaming→读书", task="检查完成")
        self.assertEqual(stat.S_IMODE(self.store.stat().st_mode), 0o700)
        self.assertEqual(stat.S_IMODE(path.stat().st_mode), 0o600)
        self.assertEqual(second["rest"], "打游戏→读书")
        self.assertEqual(first["manager"], "ceo")
        self.assertEqual([json.loads(line) for line in path.read_text().splitlines()], [first, second])

    def test_drinks(self):
        for choice, expected in [("tea→juice→sparkling", "喝茶→喝果汁→喝气泡水"),
                                 ("beer→wine→cocktail", "喝啤酒→喝葡萄酒→喝鸡尾酒")]:
            self.assertEqual(self.emit(status="done", rest=choice)["rest"], expected)
            self.assertEqual(self.emit(status="idle", rest=expected)["rest"], expected)

    def test_validation(self):
        for bad in [dict(id="../xx"), dict(manager="demo-1"), dict(role="CEO"),
                    dict(id="ceo"), dict(status="closed"), dict(task="a\nb"),
                    dict(task="x" * 241), dict(name=" "), dict(rest="coffee"),
                    dict(status="done", rest="anywhere"), dict(status="idle", rest="读书→" * 4 + "读书")]:
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                self.emit(**bad)
        self.assertFalse(self.store.exists())
        self.emit(id="ceo", role="CEO")

    def test_multi_process(self):
        def send(i):
            subprocess.run([sys.executable, "-B", bridge.__file__, "report",
                            "--id", f"t{i}", "--name", "Demo", "--role", "QA",
                            "--status", "working", "--task", "测试" * 120],
                           check=True, capture_output=True)
        with ThreadPoolExecutor(max_workers=6) as pool:
            list(pool.map(send, range(16)))
        lines = bridge.events_path().read_text().splitlines()
        self.assertEqual(16, len(lines))
        self.assertEqual({json.loads(s)["id"] for s in lines}, {f"t{i}" for i in range(16)})

    def test_paths(self):
        victim = self.base / "untouched"
        victim.write_text("safe")
        self.doc.symlink_to(victim)
        with self.assertRaises(OSError):
            bridge.codex("install", self.project)
        self.store.mkdir(mode=0o700)
        bridge.events_path().symlink_to(victim)
        with self.assertRaises(OSError):
            self.emit()
        self.assertEqual(victim.read_text(), "safe")
        via = self.base / "alias"
        via.symlink_to(self.project)
        for bad in [self.base / "x" / "..", ".", "/", via, Path.home()]:
            with self.assertRaises((OSError, ValueError)):
                bridge.codex("install", bad)
        with patch.dict(os.environ, AGENTVILLE_HOME="relative"):
            with self.assertRaises(ValueError):
                self.emit()

    def test_nonexistent_and_empty(self):
        self.assertFalse(bridge.codex("uninstall", self.project))
        self.assertTrue(bridge.codex("install", self.project))
        self.assertTrue(self.doc.exists())
        self.assertTrue(bridge.codex("uninstall", self.project))
        self.assertFalse(self.doc.exists())
        self.doc.touch()
        bridge.codex("install", self.project)
        bridge.codex("uninstall", self.project)
        self.assertEqual(b"", self.doc.read_bytes())

    def test_preserve_user_bytes(self):
        for src in ["原则".encode(), b"head\r\n", b"a\n\n", b"abc"]:
            self.doc.write_bytes(src)
            self.doc.chmod(0o640)
            self.assertTrue(bridge.codex("install", self.project))
            self.assertFalse(bridge.codex("install", self.project))
            self.assertTrue(bridge.codex("install", self.project, "en"))
            self.assertEqual(self.doc.read_bytes().count(bridge.START), 1)
            self.assertEqual(stat.S_IMODE(self.doc.stat().st_mode), 0o640)
            self.assertTrue(bridge.codex("uninstall", self.project))
            self.assertEqual(src, self.doc.read_bytes())

    def test_edited_section_and_untouched_suffix(self):
        self.doc.write_bytes(b"before\n")
        bridge.codex("install", self.project, "en")
        src = self.doc.read_bytes() + b"after\n"
        self.doc.write_bytes(src)
        bridge.codex("uninstall", self.project)
        self.assertEqual(self.doc.read_bytes(), b"before\nafter\n")
        for changed in [src + bridge.STOP, src.replace(b"working", b"edit"), src.replace(bridge.STOP, b"")]:
            self.doc.write_bytes(changed)
            for action in ["install", "uninstall"]:
                with self.assertRaises(ValueError):
                    bridge.codex(action, self.project)
                self.assertEqual(self.doc.read_bytes(), changed)

    def test_prompt_and_cli(self):
        self.assertIn("自由选择", bridge.prompt())
        self.assertIn("including declining", bridge.prompt("en"))
        frozen = str(self.base / "a b'\u4e2d$(test)")
        with patch.object(sys, "frozen", True, create=True), patch.object(sys, "executable", frozen):
            self.assertEqual(shlex.split(bridge.command()), ["$AGENTVILLE_HOME/desktop-reporter", "bridge"])
            self.assertNotIn(str(self.base),bridge.prompt())
            self.assertIn(bridge.command(), bridge.prompt())
        with redirect_stdout(StringIO()), redirect_stderr(StringIO()):
            self.assertEqual(bridge.main(["codex", "install", "--project", str(self.project)]), 0)
            self.assertEqual(bridge.main(["codex", "uninstall", "--project", str(self.project)]), 0)
            self.assertEqual(bridge.main(["prompt"]), 0)
            self.assertEqual(bridge.main(["report"]), 2)


if __name__ == "__main__":
    unittest.main()
