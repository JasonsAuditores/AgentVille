"""Release invariants for the desktop updater."""
import plistlib
import unittest
from base64 import b64decode
from pathlib import Path


class UpdateTests(unittest.TestCase):
    def test_signed_official_feed(self):
        info = plistlib.loads((Path(__file__).resolve().parents[1] / 'mac/Info.plist').read_bytes())
        self.assertEqual(info['SUFeedURL'],
                         'https://github.com/JasonsAuditores/AgentVille/releases/latest/download/appcast.xml')
        self.assertEqual(len(b64decode(info['SUPublicEDKey'], validate=True)), 32)
        for key in ('SURequireSignedFeed', 'SUVerifyUpdateBeforeExtraction', 'SURequireFeedBundleIdentifier'):
            self.assertIs(info[key], True)
        self.assertEqual(info['SUSignedFeedFailureExpirationInterval'], 0)
        self.assertFalse(info['SUAllowsAutomaticUpdates'])
        self.assertFalse(info['SUSendProfileInfo'])
        self.assertGreaterEqual(int(info['CFBundleVersion']), 3)
