"""GEN-TWIN-001 R0.2: signed synthetic observations only; never a live collector."""
import hashlib
import hmac
import json
import unittest

FIELDS = ('mode', 'account', 'device', 'board', 'os', 'entitlement', 'source',
          'check', 'event_id', 'observed_at', 'expires_at', 'result', 'evidence')
CHECKS = {'board', 'os', 'network', 'entitlement', 'warden', 'function', 'river'}
RESULTS = {'PASS', 'FAIL', 'DENIED', 'UNAVAILABLE'}


def canonical(event):
    return json.dumps(event, sort_keys=True, separators=(',', ':'), ensure_ascii=True).encode('ascii')


def sign(event, key):
    return hmac.new(key, canonical(event), hashlib.sha256).hexdigest()


class FixtureIngress:
    """Local test-only authorization map and replay set; no network or persistence."""
    def __init__(self, bindings, keys, max_age=60):
        self.bindings = bindings
        self.keys = keys
        self.max_age = max_age
        self.seen = set()
        self.revoked = set()

    def ingest(self, event, signature, now):
        if not isinstance(event, dict) or set(event) != set(FIELDS):
            return 'INVALID'
        if type(now) is not int or type(event['observed_at']) is not int or type(event['expires_at']) is not int:
            return 'INVALID'
        if any(not isinstance(event[k], str) or not 1 <= len(event[k]) <= 256
               for k in FIELDS if k not in ('observed_at', 'expires_at')):
            return 'INVALID'
        if event['mode'] != 'synthetic' or not event['evidence'].startswith('fixture:') or len(event['evidence']) <= 8:
            return 'INVALID'
        if event['check'] not in CHECKS or event['result'] not in RESULTS:
            return 'INVALID'
        source = event['source']
        key = self.keys.get(source)
        if not key or not isinstance(signature, str) or not signature.isascii() or len(signature) != 64 or not hmac.compare_digest(sign(event, key), signature):
            return 'UNAUTHENTICATED'
        binding = self.bindings.get((event['account'], event['device']))
        if not binding or (event['account'], event['device']) in self.revoked:
            return 'DENIED'
        if any(event[k] != binding[k] for k in ('board', 'os', 'entitlement')):
            return 'DENIED'
        if binding['sources'].get(event['check']) != source:
            return 'DENIED'
        if not event['observed_at'] <= now < event['expires_at'] or not 0 <= now-event['observed_at'] <= self.max_age or not 0 < event['expires_at']-event['observed_at'] <= self.max_age:
            return 'STALE_OR_INVALID_TIME'
        replay = (source, event['event_id'])
        if replay in self.seen:
            return 'REPLAY'
        self.seen.add(replay)
        return 'ACCEPTED_FIXTURE'


class Qualification(unittest.TestCase):
    def setUp(self):
        self.key = b'fixture-only-device-key'
        self.cloud_key = b'fixture-only-cloud-key'
        self.event = dict(mode='synthetic', account='fixture-account', device='fixture-phone',
                          board='fixture-board', os='fixture-os-v1', entitlement='fixture-package',
                          source='fixture-device', check='os', event_id='fixture-event-1',
                          observed_at=990, expires_at=1030, result='PASS', evidence='fixture:os')
        self.ingress = FixtureIngress({('fixture-account', 'fixture-phone'): {
            'board': 'fixture-board', 'os': 'fixture-os-v1', 'entitlement': 'fixture-package',
            'sources': {'os': 'fixture-device', 'entitlement': 'fixture-cloud'}}},
            {'fixture-device': self.key, 'fixture-cloud': self.cloud_key})

    def submit(self, **changes):
        event = dict(self.event, **changes)
        return self.ingress.ingest(event, sign(event, self.key), 1000)

    def test_valid(self): self.assertEqual(self.submit(), 'ACCEPTED_FIXTURE')
    def test_replay(self):
        self.assertEqual(self.submit(), 'ACCEPTED_FIXTURE')
        self.assertEqual(self.submit(), 'REPLAY')
    def test_cross_account(self): self.assertEqual(self.submit(account='other'), 'DENIED')
    def test_wrong_board(self): self.assertEqual(self.submit(board='other'), 'DENIED')
    def test_wrong_os(self): self.assertEqual(self.submit(os='other'), 'DENIED')
    def test_wrong_entitlement(self): self.assertEqual(self.submit(entitlement='other'), 'DENIED')
    def test_source_scope(self): self.assertEqual(self.submit(check='entitlement'), 'DENIED')
    def test_cloud_authority(self):
        event = dict(self.event, source='fixture-cloud', check='entitlement')
        self.assertEqual(self.ingress.ingest(event, sign(event, self.cloud_key), 1000), 'ACCEPTED_FIXTURE')
    def test_tampered(self):
        self.assertEqual(self.ingress.ingest(dict(self.event, result='FAIL'), sign(self.event, self.key), 1000), 'UNAUTHENTICATED')
    def test_stale(self): self.assertEqual(self.submit(observed_at=900), 'STALE_OR_INVALID_TIME')
    def test_expiry(self): self.assertEqual(self.submit(expires_at=1000), 'STALE_OR_INVALID_TIME')
    def test_future(self): self.assertEqual(self.submit(observed_at=1001), 'STALE_OR_INVALID_TIME')
    def test_revoked(self):
        self.ingress.revoked.add(('fixture-account', 'fixture-phone'))
        self.assertEqual(self.submit(), 'DENIED')
    def test_live_refused(self): self.assertEqual(self.submit(mode='live'), 'INVALID')
    def test_missing_evidence(self): self.assertEqual(self.submit(evidence=''), 'INVALID')
    def test_unknown_field(self): self.assertEqual(self.submit(extra='x'), 'INVALID')
    def test_invalid_signature(self): self.assertEqual(self.ingress.ingest(self.event, 'é'*64, 1000), 'UNAUTHENTICATED')


if __name__ == '__main__':
    unittest.main(verbosity=2)
