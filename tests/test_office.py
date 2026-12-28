from pathlib import Path
import json
import os
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import bridge
import office


class OfficeTest(unittest.TestCase):
    def setUp(self):
        temp=tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        env=patch.dict(os.environ,AGENTVILLE_HOME=str(Path(temp.name)/"office"))
        env.start()
        self.addCleanup(env.stop)

    def submit(self,uid,status,job="Launch",rest=""):
        return bridge.report(id=uid,name=uid.title(),role="Design",task="Review",
                             status=status,job=job,rest=rest)

    def state(self,now=None):
        return office.snapshot(office.configure(),office.reports(),now or int(office.time.time()))

    def test_transition(self):
        self.assertTrue(self.state()["demo"])
        self.submit("one","working")
        self.submit("two","working")
        self.submit("one","done",rest="gaming")
        s=self.state()
        self.assertFalse(s["demo"])
        self.assertEqual([a["id"] for a in s["active"]],["two"])
        self.assertEqual(s["tasks"][0]["working"],1)
        self.assertEqual(s["recent"][0]["breakChoice"],"打游戏")
        self.assertEqual(len(s["tasks"][0]["members"]),2)
        self.submit("one","working","Next")
        t=self.state()
        self.assertEqual(len(t["active"]),2)
        self.assertFalse(t["tasks"][-1]["members"][0]["latestRun"])
        self.assertEqual(t["tasks"][-1]["key"],s["tasks"][0]["key"])

    def test_idle_and_expiry(self):
        a=self.submit("one","working",job="")
        self.assertEqual(len(self.state(a["ts"]+1801)["pending"]),1)
        self.submit("one","done",job="")
        self.assertEqual(len(self.state()["tasks"]),1)
        self.submit("one","working",job="")
        self.assertEqual(len(self.state()["tasks"]),2)

    def test_configuration(self):
        office.configure({"company":"Nova & Co","ceo":"Moon","language":"en"})
        self.assertEqual(self.state()["history"][0]["owner"],"Moon")
        self.assertEqual(office.configure()["company"],"Nova & Co")
        with self.assertRaises(ValueError):
            office.configure({"logo":"other"})
        self.assertFalse(bridge.events_path().exists())

    def test_unrecognized_records(self):
        a=self.submit("one","done")
        a["rest"]="unknown"
        bridge.events_path().write_text("incomplete\n"+json.dumps(a)+"\n")
        self.assertEqual(self.state()["recent"][0]["breakChoice"],"")
        self.assertNotIn("/bridge.py",office.FILES)


if __name__=="__main__":
    unittest.main()
