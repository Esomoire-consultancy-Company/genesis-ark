-- GEN-SVC-004 R0.1: standalone PostgreSQL candidate, NOT a deployed migration.
-- Apply only to an empty, explicitly authorized development database/schema.
BEGIN;
CREATE SCHEMA electronics_service;
REVOKE ALL ON SCHEMA electronics_service FROM PUBLIC;
CREATE TABLE electronics_service.location (
 tenant_id uuid NOT NULL, location_id uuid NOT NULL, registry_ref text NOT NULL,
 PRIMARY KEY(tenant_id,location_id)
);
CREATE TABLE electronics_service.membership (
 tenant_id uuid NOT NULL, location_id uuid NOT NULL, actor_id uuid NOT NULL,
 role text NOT NULL CHECK(role IN ('customer','reception','engineer','finance','warranty','technician','inventory','quality')),
 expires_at timestamptz NOT NULL, revoked_at timestamptz,
 PRIMARY KEY(tenant_id,location_id,actor_id),
 FOREIGN KEY(tenant_id,location_id) REFERENCES electronics_service.location
);
CREATE TABLE electronics_service.device (
 tenant_id uuid NOT NULL, device_id uuid NOT NULL, owner_id uuid NOT NULL,
 model_ref text NOT NULL, passport_ref text NOT NULL,
 PRIMARY KEY(tenant_id,device_id), UNIQUE(tenant_id,passport_ref)
);
CREATE TABLE electronics_service.work_order (
 tenant_id uuid NOT NULL, location_id uuid NOT NULL, order_id uuid NOT NULL,
 device_id uuid NOT NULL, customer_id uuid NOT NULL, assigned_id uuid,
 status text NOT NULL CHECK(status IN ('received','diagnosed','quoted','approved','assigned','repaired','quality_passed','closed')),
 revision integer NOT NULL CHECK(revision>0), symptom text NOT NULL, failure_code text,
 payer text CHECK(payer IN ('customer','warranty')), quote_paise bigint CHECK(quote_paise>=0),
 coverage_ref text, approval_actor uuid, repair_ref text, quality_ref text, receipt_ref text,
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 PRIMARY KEY(tenant_id,location_id,order_id),
 FOREIGN KEY(tenant_id,location_id) REFERENCES electronics_service.location,
 FOREIGN KEY(tenant_id,device_id) REFERENCES electronics_service.device,
 FOREIGN KEY(tenant_id,location_id,customer_id) REFERENCES electronics_service.membership(tenant_id,location_id,actor_id),
 FOREIGN KEY(tenant_id,location_id,assigned_id) REFERENCES electronics_service.membership(tenant_id,location_id,actor_id)
);
CREATE TABLE electronics_service.stock (
 tenant_id uuid NOT NULL, location_id uuid NOT NULL, part_id uuid NOT NULL,
 model_ref text NOT NULL, batch_ref text NOT NULL, qty integer NOT NULL CHECK(qty>=0),
 unit_paise bigint NOT NULL CHECK(unit_paise>=0),
 PRIMARY KEY(tenant_id,location_id,part_id),
 FOREIGN KEY(tenant_id,location_id) REFERENCES electronics_service.location
);
CREATE TABLE electronics_service.evidence (
 tenant_id uuid NOT NULL, location_id uuid NOT NULL, request_id uuid NOT NULL,
 order_id uuid NOT NULL, actor_id uuid NOT NULL, verb text NOT NULL,
 from_status text, to_status text NOT NULL, revision integer NOT NULL,
 recorded_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 PRIMARY KEY(tenant_id,location_id,request_id),
 UNIQUE(tenant_id,location_id,order_id,revision),
 FOREIGN KEY(tenant_id,location_id,order_id) REFERENCES electronics_service.work_order,
 FOREIGN KEY(tenant_id,location_id,actor_id) REFERENCES electronics_service.membership(tenant_id,location_id,actor_id)
);
CREATE TABLE electronics_service.part_movement (
 tenant_id uuid NOT NULL, location_id uuid NOT NULL, request_id uuid NOT NULL,
 order_id uuid NOT NULL, part_id uuid NOT NULL, qty integer NOT NULL CHECK(qty>0),
 unit_paise bigint NOT NULL CHECK(unit_paise>=0),
 PRIMARY KEY(tenant_id,location_id,request_id),
 FOREIGN KEY(tenant_id,location_id,order_id) REFERENCES electronics_service.work_order,
 FOREIGN KEY(tenant_id,location_id,part_id) REFERENCES electronics_service.stock,
 FOREIGN KEY(tenant_id,location_id,request_id) REFERENCES electronics_service.evidence DEFERRABLE INITIALLY DEFERRED
);
ALTER TABLE electronics_service.location ENABLE ROW LEVEL SECURITY;
ALTER TABLE electronics_service.membership ENABLE ROW LEVEL SECURITY;
ALTER TABLE electronics_service.device ENABLE ROW LEVEL SECURITY;
ALTER TABLE electronics_service.work_order ENABLE ROW LEVEL SECURITY;
ALTER TABLE electronics_service.stock ENABLE ROW LEVEL SECURITY;
ALTER TABLE electronics_service.evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE electronics_service.part_movement ENABLE ROW LEVEL SECURITY;
-- No direct RLS policies: default deny. Only owner-controlled procedures are intended.
REVOKE ALL ON ALL TABLES IN SCHEMA electronics_service FROM PUBLIC;

-- The actor argument is trusted ONLY from a server gateway that validates DigitalMe
-- session, Warden grant and location scope. Never grant EXECUTE to browser roles.
CREATE FUNCTION electronics_service.act(t uuid,l uuid,a uuid,o uuid,r integer,k uuid,v text,p jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE
 m text; w electronics_service.work_order%ROWTYPE; d electronics_service.device%ROWTYPE;
 s electronics_service.stock%ROWTYPE; oldstate text; target uuid; q integer;
 amount bigint; nextstate text;
BEGIN
 IF t IS NULL OR l IS NULL OR a IS NULL OR o IS NULL OR r IS NULL OR k IS NULL OR v IS NULL
 OR p IS NULL OR jsonb_typeof(p)<>'object' THEN RAISE EXCEPTION 'missing command fields' USING ERRCODE='22023'; END IF;
 SELECT role INTO m FROM electronics_service.membership WHERE tenant_id=t AND location_id=l AND actor_id=a
 AND revoked_at IS NULL AND expires_at>clock_timestamp() FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'membership denied' USING ERRCODE='42501'; END IF;
 IF v='intake' THEN
   IF m<>'reception' OR r<>0 THEN RAISE EXCEPTION 'intake denied' USING ERRCODE='42501'; END IF;
   SELECT * INTO d FROM electronics_service.device WHERE tenant_id=t AND device_id=(p->>'device_id')::uuid;
   IF NOT FOUND OR coalesce(btrim(p->>'symptom'),'')='' THEN RAISE EXCEPTION 'device or symptom missing' USING ERRCODE='22023'; END IF;
   IF NOT EXISTS(SELECT 1 FROM electronics_service.membership WHERE tenant_id=t AND location_id=l AND actor_id=d.owner_id AND role='customer' AND revoked_at IS NULL AND expires_at>clock_timestamp()) THEN RAISE EXCEPTION 'customer membership denied' USING ERRCODE='42501'; END IF;
   INSERT INTO electronics_service.work_order(tenant_id,location_id,order_id,device_id,customer_id,status,revision,symptom)
   VALUES(t,l,o,d.device_id,d.owner_id,'received',1,p->>'symptom') RETURNING * INTO w;
 ELSE
   SELECT * INTO w FROM electronics_service.work_order WHERE tenant_id=t AND location_id=l AND order_id=o FOR UPDATE;
   IF NOT FOUND OR (m='customer' AND w.customer_id<>a) OR (m='technician' AND w.assigned_id IS DISTINCT FROM a) THEN RAISE EXCEPTION 'order denied' USING ERRCODE='42501'; END IF;
   IF w.revision<>r THEN RAISE EXCEPTION 'stale revision' USING ERRCODE='40001'; END IF;
   oldstate:=w.status; nextstate:=w.status;
   CASE v
   WHEN 'diagnose' THEN
     IF m<>'engineer' OR w.status<>'received' OR coalesce(btrim(p->>'failure_code'),'')='' THEN RAISE EXCEPTION 'diagnosis denied' USING ERRCODE='42501'; END IF;
     w.failure_code:=p->>'failure_code'; nextstate:='diagnosed';
   WHEN 'quote' THEN
     IF m<>'finance' OR w.status<>'diagnosed' OR coalesce(p->>'payer','') NOT IN ('customer','warranty') THEN RAISE EXCEPTION 'quote denied' USING ERRCODE='42501'; END IF;
     amount:=(p->>'amount_paise')::bigint;
     IF amount IS NULL OR amount<0 OR (p->>'payer'='warranty' AND coalesce(btrim(p->>'coverage_ref'),'')='') THEN RAISE EXCEPTION 'invalid quote' USING ERRCODE='22023'; END IF;
     w.payer:=p->>'payer'; w.quote_paise:=amount; w.coverage_ref:=p->>'coverage_ref'; nextstate:='quoted';
   WHEN 'approve' THEN
     IF w.status<>'quoted' OR NOT ((w.payer='customer' AND m='customer' AND w.customer_id=a) OR (w.payer='warranty' AND m='warranty')) THEN RAISE EXCEPTION 'approval denied' USING ERRCODE='42501'; END IF;
     w.approval_actor:=a; nextstate:='approved';
   WHEN 'assign' THEN
     IF m<>'engineer' OR w.status<>'approved' THEN RAISE EXCEPTION 'assignment denied' USING ERRCODE='42501'; END IF;
     target:=(p->>'technician_id')::uuid;
     IF NOT EXISTS(SELECT 1 FROM electronics_service.membership WHERE tenant_id=t AND location_id=l AND actor_id=target AND role='technician' AND revoked_at IS NULL AND expires_at>clock_timestamp()) THEN RAISE EXCEPTION 'technician denied' USING ERRCODE='42501'; END IF;
     w.assigned_id:=target; nextstate:='assigned';
   WHEN 'consume' THEN
     IF m<>'inventory' OR w.status<>'assigned' THEN RAISE EXCEPTION 'stock operation denied' USING ERRCODE='42501'; END IF;
     q:=(p->>'qty')::integer; IF q IS NULL OR q<=0 THEN RAISE EXCEPTION 'invalid quantity' USING ERRCODE='22023'; END IF;
     SELECT * INTO d FROM electronics_service.device WHERE tenant_id=t AND device_id=w.device_id;
     UPDATE electronics_service.stock SET qty=qty-q WHERE tenant_id=t AND location_id=l AND part_id=(p->>'part_id')::uuid AND model_ref=d.model_ref AND qty>=q RETURNING * INTO s;
     IF NOT FOUND THEN RAISE EXCEPTION 'insufficient or incompatible stock' USING ERRCODE='22023'; END IF;
     INSERT INTO electronics_service.part_movement VALUES(t,l,k,o,s.part_id,q,s.unit_paise);
   WHEN 'repair' THEN
     IF m<>'technician' OR w.status<>'assigned' OR coalesce(btrim(p->>'repair_ref'),'')='' THEN RAISE EXCEPTION 'repair denied' USING ERRCODE='42501'; END IF;
     w.repair_ref:=p->>'repair_ref'; nextstate:='repaired';
   WHEN 'quality' THEN
     IF m<>'quality' OR w.status<>'repaired' OR coalesce(btrim(p->>'quality_ref'),'')='' OR (p->>'pass') IS NULL THEN RAISE EXCEPTION 'QA denied' USING ERRCODE='42501'; END IF;
     w.quality_ref:=p->>'quality_ref'; nextstate:=CASE WHEN (p->>'pass')::boolean THEN 'quality_passed' ELSE 'assigned' END;
   WHEN 'handback' THEN
     IF m<>'customer' OR w.status<>'quality_passed' OR coalesce(btrim(p->>'receipt_ref'),'')='' THEN RAISE EXCEPTION 'handback denied' USING ERRCODE='42501'; END IF;
     w.receipt_ref:=p->>'receipt_ref'; nextstate:='closed';
   ELSE RAISE EXCEPTION 'unknown verb' USING ERRCODE='22023';
   END CASE;
   UPDATE electronics_service.work_order SET status=nextstate,revision=r+1,failure_code=w.failure_code,
   payer=w.payer,quote_paise=w.quote_paise,coverage_ref=w.coverage_ref,approval_actor=w.approval_actor,
   assigned_id=w.assigned_id,repair_ref=w.repair_ref,quality_ref=w.quality_ref,receipt_ref=w.receipt_ref
   WHERE tenant_id=t AND location_id=l AND order_id=o RETURNING * INTO w;
 END IF;
 INSERT INTO electronics_service.evidence(tenant_id,location_id,request_id,order_id,actor_id,verb,from_status,to_status,revision)
 VALUES(t,l,k,o,a,v,oldstate,w.status,w.revision);
 RETURN jsonb_build_object('order_id',o,'status',w.status,'revision',w.revision);
END;
$fn$;
REVOKE ALL ON FUNCTION electronics_service.act(uuid,uuid,uuid,uuid,integer,uuid,text,jsonb) FROM PUBLIC;

CREATE FUNCTION electronics_service.order_status(t uuid,l uuid,a uuid,o uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE m text; w electronics_service.work_order%ROWTYPE;
BEGIN
 SELECT role INTO m FROM electronics_service.membership WHERE tenant_id=t AND location_id=l AND actor_id=a AND revoked_at IS NULL AND expires_at>clock_timestamp();
 IF NOT FOUND THEN RAISE EXCEPTION 'membership denied' USING ERRCODE='42501'; END IF;
 SELECT * INTO w FROM electronics_service.work_order WHERE tenant_id=t AND location_id=l AND order_id=o;
 IF NOT FOUND OR (m='customer' AND w.customer_id<>a) OR (m='technician' AND w.assigned_id IS DISTINCT FROM a) THEN RAISE EXCEPTION 'order denied' USING ERRCODE='42501'; END IF;
 RETURN jsonb_build_object('order_id',o,'status',w.status,'revision',w.revision,'payer',w.payer,'quote_paise',w.quote_paise);
END;
$fn$;
REVOKE ALL ON FUNCTION electronics_service.order_status(uuid,uuid,uuid,uuid) FROM PUBLIC;
COMMIT;
