"""GEN-CASE-001: SQLite-backed synthetic case ledger. No production integrations."""
import hashlib
import json
import sqlite3
import tempfile
import unittest
from pathlib import Path


def canonical(value):
    return json.dumps(value, sort_keys=True, separators=(',', ':'))


class CaseLedger:
    def __init__(self, path, mandates, receipts):
        self.db = sqlite3.connect(path, isolation_level=None)
        self.db.row_factory = sqlite3.Row
        self.mandates = mandates  # Independent fixture authority; not request fields.
        self.receipts = receipts  # Independent fixture evidence; not customer claims.
        self.db.executescript('''
        CREATE TABLE IF NOT EXISTS cases (
          account TEXT NOT NULL, id TEXT NOT NULL, context TEXT NOT NULL,
          target TEXT NOT NULL, state TEXT NOT NULL, owner TEXT, version INTEGER NOT NULL,
          PRIMARY KEY(account,id));
        CREATE TABLE IF NOT EXISTS events (
          account TEXT NOT NULL, event_id TEXT NOT NULL, case_id TEXT NOT NULL,
          fingerprint TEXT NOT NULL, payload TEXT NOT NULL, result TEXT NOT NULL, observed_at INTEGER NOT NULL,
          PRIMARY KEY(account,event_id));
        ''')

    def close(self):
        self.db.close()

    def apply(self, e, now):
        def deny(reason):
            return {'status': 'DENIED_FIXTURE', 'reason': reason}
        keys = {'mode','account','context','case_id','target','actor','event_id','action','version','owner','receipt'}
        if not isinstance(e, dict) or set(e) != keys or e['mode'] != 'synthetic':
            return deny('FIXTURE_ONLY')
        if type(now) is not int or type(e['version']) is not int or e['version'] < 0:
            return deny('INVALID')
        if e['context'] not in ('DigitalMe','VCloud') or any(not isinstance(e[k], str) or not e[k].startswith('fixture-') or len(e[k]) > 100 for k in ('account','case_id','target','actor','event_id')):
            return deny('INVALID')
        if any(e[k] is not None and (not isinstance(e[k],str) or not e[k].startswith('fixture-') or len(e[k]) > 100) for k in ('owner','receipt')):
            return deny('INVALID')
        action = e['action']
        if not isinstance(action,str) or action not in ('OPEN','ASSIGN','START','ESCALATE','RESOLVE','CLOSE','REOPEN'):
            return deny('UNKNOWN_ACTION')
        m = self.mandates.get((e['account'],e['actor']))
        if not m or m['context'] != e['context'] or m['revoked'] or not m['from'] <= now < m['until'] or action not in m['actions'] or e['target'] not in m['targets']:
            return deny('MANDATE')
        digest = hashlib.sha256(canonical(e).encode()).hexdigest()
        self.db.execute('BEGIN IMMEDIATE')
        try:
            result = self._apply(e, m, now, digest, deny)
            self.db.execute('COMMIT')
            return result
        except Exception:
            self.db.execute('ROLLBACK')
            raise

    def _apply(self,e,m,now,digest,deny):
        account, cid, action = e['account'],e['case_id'],e['action']
        old = self.db.execute('SELECT * FROM events WHERE account=? AND event_id=?',(account,e['event_id'])).fetchone()
        if old:
            return json.loads(old['result']) if old['fingerprint']==digest else deny('IDEMPOTENCY_CONFLICT')
        case = self.db.execute('SELECT * FROM cases WHERE account=? AND id=?',(account,cid)).fetchone()
        if action=='OPEN':
            if case or e['version']!=0 or e['owner'] is not None or e['receipt'] is not None:
                return deny('OPEN_CONFLICT')
            state, owner, version = 'TRIAGE_PENDING',None,1
        else:
            if not case or case['context']!=e['context'] or case['target']!=e['target']:
                return deny('CASE_SCOPE')
            if case['version']!=e['version']:
                return deny('VERSION_CONFLICT')
            transitions={'ASSIGN':('TRIAGE_PENDING','ASSIGNED'),'START':('ASSIGNED','IN_PROGRESS'),'ESCALATE':('IN_PROGRESS','ASSIGNED'),'RESOLVE':('IN_PROGRESS','RESOLUTION_PENDING'),'CLOSE':('RESOLUTION_PENDING','CLOSED'),'REOPEN':('CLOSED','TRIAGE_PENDING')}
            before,state=transitions[action]
            if case['state']!=before:
                return deny('STATE_CONFLICT')
            owner,version=case['owner'],case['version']+1
            if action in ('ASSIGN','ESCALATE'):
                if e['owner'] not in m['owners']:
                    return deny('OWNER_SCOPE')
                owner=e['owner']
            elif e['owner'] is not None:
                return deny('UNEXPECTED_OWNER')
            if action in ('START','ESCALATE','RESOLVE') and case['owner']!=e['actor']:
                return deny('NOT_CASE_OWNER')
            if action in ('RESOLVE','CLOSE'):
                receipt=self.receipts.get(e['receipt'])
                if not receipt or receipt['account']!=account or receipt['case_id']!=cid or receipt['target']!=e['target'] or receipt['action']!=action or receipt['version']!=e['version'] or not receipt['verified'] or not receipt['from']<=now<receipt['until']:
                    return deny('EVIDENCE_REQUIRED')
            elif e['receipt'] is not None:
                return deny('UNEXPECTED_EVIDENCE')
            if action=='REOPEN':
                owner=None
        result={'status':'ACCEPTED_FIXTURE','state':state,'version':version,'owner':owner,'external_dispatch':False}
        self.db.execute('INSERT INTO cases VALUES (?,?,?,?,?,?,?) ON CONFLICT(account,id) DO UPDATE SET state=excluded.state,owner=excluded.owner,version=excluded.version',(account,cid,e['context'],e['target'],state,owner,version))
        self.db.execute('INSERT INTO events VALUES (?,?,?,?,?,?,?)',(account,e['event_id'],cid,digest,canonical(e),canonical(result),now))
        return result


class Qualification(unittest.TestCase):
    def test_lifecycle(self):
        with tempfile.TemporaryDirectory() as d:
            path=Path(d)/'cases.sqlite3'
            account,actor,cid,target='fixture-personal','fixture-agent','fixture-case','fixture-tv'
            actions=['OPEN','ASSIGN','START','ESCALATE','RESOLVE','CLOSE','REOPEN']
            m={(account,actor):dict(context='DigitalMe',revoked=False,actions=actions,targets=[target],owners=[actor,'fixture-engineer'],**{'from':0,'until':100})}
            def receipt(action,version):
                return dict(account=account,case_id=cid,target=target,action=action,version=version,verified=True,**{'from':0,'until':100})
            receipts={'fixture-resolve':receipt('RESOLVE',3),'fixture-close':receipt('CLOSE',4)}
            ledger=CaseLedger(path,m,receipts)
            def event(action,version,**extra):
                return dict(mode='synthetic',account=account,context='DigitalMe',case_id=cid,target=target,actor=actor,event_id='fixture-'+action.lower()+str(version),action=action,version=version,owner=None,receipt=None,**{}) | extra
            def check(e,expected,field='status',now=10):
                self.assertEqual(ledger.apply(e,now)[field],expected)
            opened=event('OPEN',0)
            check(opened,'TRIAGE_PENDING','state')
            check(opened,1,'version')
            check(opened|{'target':'fixture-other'},'DENIED_FIXTURE')
            check(opened|{'context':'VCloud'},'DENIED_FIXTURE')
            check(opened|{'mode':'live'},'DENIED_FIXTURE')
            check(opened|{'account':'fixture-other'},'DENIED_FIXTURE')
            check(event('CLOSE',1),'DENIED_FIXTURE')
            check(event('ASSIGN',1,owner='fixture-unknown'),'DENIED_FIXTURE')
            check(event('ASSIGN',1,owner=actor),'ASSIGNED','state')
            check(event('START',1),'DENIED_FIXTURE')
            check(event('START',2),'IN_PROGRESS','state')
            check(event('RESOLVE',3),'DENIED_FIXTURE')
            check(event('RESOLVE',3,receipt='fixture-close'),'DENIED_FIXTURE')
            check(event('RESOLVE',3,receipt='fixture-resolve'),'RESOLUTION_PENDING','state')
            ledger.close()
            ledger=CaseLedger(path,m,receipts)
            check(opened,1,'version')  # Replay survives process restart.
            check(event('CLOSE',4),'DENIED_FIXTURE')
            receipts['fixture-close']['until']=10
            check(event('CLOSE',4,receipt='fixture-close'),'DENIED_FIXTURE')
            receipts['fixture-close']['until']=100
            closed=event('CLOSE',4,receipt='fixture-close')
            check(closed,'CLOSED','state')
            check(closed,5,'version')
            check(closed|{'receipt':'fixture-other'},'DENIED_FIXTURE')
            check(event('REOPEN',5),'TRIAGE_PENDING','state')
            check(event('ASSIGN',6,owner=actor),'DENIED_FIXTURE',now=100)
            m[(account,actor)]['revoked']=True
            check(event('ASSIGN',6,owner=actor),'DENIED_FIXTURE')
            self.assertEqual(ledger.db.execute('SELECT COUNT(*) FROM events').fetchone()[0],6)
            self.assertEqual(ledger.db.execute('SELECT version FROM cases').fetchone()[0],6)
            self.assertEqual(ledger.db.execute('SELECT COUNT(*) FROM events WHERE observed_at=10').fetchone()[0],6)
            ledger.close()

    def test_enterprise_escalation(self):
        with tempfile.TemporaryDirectory() as d:
            tenant,other,agent,engineer,target='fixture-company','fixture-other','fixture-agent','fixture-engineer','fixture-laptop'
            actions=['OPEN','ASSIGN','START','ESCALATE']
            def mandate(context):
                return dict(context=context,revoked=False,actions=actions,targets=[target],owners=[agent,engineer],**{'from':0,'until':100})
            m={(tenant,agent):mandate('VCloud'),(tenant,engineer):mandate('VCloud'),(other,agent):mandate('VCloud')}
            ledger=CaseLedger(Path(d)/'cases.sqlite3',m,{})
            def send(action,version,actor=agent,account=tenant,owner=None):
                e=dict(mode='synthetic',context='VCloud',account=account,case_id='fixture-case',target=target,actor=actor,event_id='fixture-'+action.lower()+str(version),action=action,version=version,owner=owner,receipt=None)
                return ledger.apply(e,10)
            self.assertEqual(send('OPEN',0)['state'],'TRIAGE_PENDING')
            self.assertEqual(send('OPEN',0,account=other)['state'],'TRIAGE_PENDING')
            self.assertEqual(send('ASSIGN',1,owner=agent)['state'],'ASSIGNED')
            self.assertEqual(send('START',2,actor=engineer)['reason'],'NOT_CASE_OWNER')
            self.assertEqual(send('START',2)['state'],'IN_PROGRESS')
            self.assertEqual(send('ESCALATE',3,owner=engineer)['owner'],engineer)
            self.assertEqual(send('START',4)['reason'],'NOT_CASE_OWNER')
            self.assertEqual(send('START',4,actor=engineer)['state'],'IN_PROGRESS')
            self.assertEqual(send('START',2,account=other)['reason'],'VERSION_CONFLICT')
            self.assertEqual(ledger.db.execute('SELECT COUNT(*) FROM cases').fetchone()[0],2)
            self.assertEqual(ledger.db.execute('SELECT version FROM cases WHERE account=?',(other,)).fetchone()[0],1)
            ledger.close()

if __name__=='__main__':
    unittest.main(verbosity=2)
