-- GEN-SVC-004 acceptance suite. Run as schema owner on a disposable database only.
-- All fixtures roll back, including after a failed assertion if client stops.
BEGIN;
DO $test$
DECLARE
 t uuid:=gen_random_uuid(); l uuid:=gen_random_uuid(); t2 uuid:=gen_random_uuid(); l2 uuid:=gen_random_uuid();
 a uuid:=gen_random_uuid(); e uuid:=gen_random_uuid(); f uuid:=gen_random_uuid(); c uuid:=gen_random_uuid();
 tech uuid:=gen_random_uuid(); inv uuid:=gen_random_uuid(); qa uuid:=gen_random_uuid(); stranger uuid:=gen_random_uuid();
 d uuid:=gen_random_uuid(); o uuid:=gen_random_uuid(); part uuid:=gen_random_uuid(); key1 uuid:=gen_random_uuid();
 result jsonb; n integer; denied boolean;
BEGIN
 INSERT INTO electronics_service.location VALUES(t,l,'fixture-location'),(t2,l2,'fixture-other');
 INSERT INTO electronics_service.membership(tenant_id,location_id,actor_id,role,expires_at)
 SELECT t,l,x.id,x.role,now()+interval '1 day' FROM (VALUES(a,'reception'),(e,'engineer'),(f,'finance'),(c,'customer'),(tech,'technician'),(inv,'inventory'),(qa,'quality')) x(id,role);
 INSERT INTO electronics_service.membership(tenant_id,location_id,actor_id,role,expires_at)
 VALUES(t2,l2,stranger,'engineer',now()+interval '1 day');
 INSERT INTO electronics_service.device VALUES(t,d,c,'model-a','fixture-passport');
 INSERT INTO electronics_service.stock VALUES(t,l,part,'model-a','fixture-batch',2,70000);
 result:=electronics_service.act(t,l,a,o,0,gen_random_uuid(),'intake',jsonb_build_object('device_id',d,'symptom','battery'));
 IF result->>'status'<>'received' THEN RAISE EXCEPTION 'intake failed'; END IF;
 denied:=false;
 BEGIN PERFORM electronics_service.act(t,l,stranger,o,1,gen_random_uuid(),'diagnose','{"failure_code":"BAT"}'); EXCEPTION WHEN insufficient_privilege THEN denied:=true; END;
 IF NOT denied THEN RAISE EXCEPTION 'cross tenant denial missing'; END IF;
 PERFORM electronics_service.act(t,l,e,o,1,gen_random_uuid(),'diagnose','{"failure_code":"BAT"}');
 denied:=false;
 BEGIN PERFORM electronics_service.act(t,l,f,o,1,gen_random_uuid(),'quote','{"payer":"customer","amount_paise":100000}'); EXCEPTION WHEN serialization_failure THEN denied:=true; END;
 IF NOT denied THEN RAISE EXCEPTION 'stale revision accepted'; END IF;
 PERFORM electronics_service.act(t,l,f,o,2,gen_random_uuid(),'quote','{"payer":"customer","amount_paise":100000}');
 denied:=false;
 BEGIN PERFORM electronics_service.act(t,l,f,o,3,gen_random_uuid(),'approve','{}'); EXCEPTION WHEN insufficient_privilege THEN denied:=true; END;
 IF NOT denied THEN RAISE EXCEPTION 'wrong approver accepted'; END IF;
 PERFORM electronics_service.act(t,l,c,o,3,gen_random_uuid(),'approve','{}');
 PERFORM electronics_service.act(t,l,e,o,4,gen_random_uuid(),'assign',jsonb_build_object('technician_id',tech));
 denied:=false;
 BEGIN PERFORM electronics_service.act(t,l,inv,o,5,gen_random_uuid(),'consume',jsonb_build_object('part_id',part,'qty',3)); EXCEPTION WHEN invalid_parameter_value THEN denied:=true; END;
 IF NOT denied THEN RAISE EXCEPTION 'oversell accepted'; END IF;
 PERFORM electronics_service.act(t,l,inv,o,5,key1,'consume',jsonb_build_object('part_id',part,'qty',1));
 denied:=false;
 BEGIN PERFORM electronics_service.act(t,l,inv,o,6,key1,'consume',jsonb_build_object('part_id',part,'qty',1)); EXCEPTION WHEN unique_violation THEN denied:=true; END;
 IF NOT denied THEN RAISE EXCEPTION 'duplicate key accepted'; END IF;
 SELECT qty INTO n FROM electronics_service.stock WHERE tenant_id=t AND location_id=l AND part_id=part;
 IF n<>1 THEN RAISE EXCEPTION 'atomic rollback failed'; END IF;
 PERFORM electronics_service.act(t,l,tech,o,6,gen_random_uuid(),'repair','{"repair_ref":"fixture-repair"}');
 denied:=false;
 BEGIN PERFORM electronics_service.act(t,l,tech,o,7,gen_random_uuid(),'quality','{"quality_ref":"self","pass":true}'); EXCEPTION WHEN insufficient_privilege THEN denied:=true; END;
 IF NOT denied THEN RAISE EXCEPTION 'technician self-QA accepted'; END IF;
 PERFORM electronics_service.act(t,l,qa,o,7,gen_random_uuid(),'quality','{"quality_ref":"fixture-fail","pass":false}');
 denied:=false;
 BEGIN PERFORM electronics_service.act(t,l,c,o,8,gen_random_uuid(),'handback','{"receipt_ref":"premature"}'); EXCEPTION WHEN insufficient_privilege THEN denied:=true; END;
 IF NOT denied THEN RAISE EXCEPTION 'premature release accepted'; END IF;
 PERFORM electronics_service.act(t,l,tech,o,8,gen_random_uuid(),'repair','{"repair_ref":"fixture-rework"}');
 PERFORM electronics_service.act(t,l,qa,o,9,gen_random_uuid(),'quality','{"quality_ref":"fixture-pass","pass":true}');
 result:=electronics_service.act(t,l,c,o,10,gen_random_uuid(),'handback','{"receipt_ref":"fixture-receipt"}');
 IF result->>'status'<>'closed' THEN RAISE EXCEPTION 'handback failed'; END IF;
 SELECT count(*) INTO n FROM electronics_service.evidence WHERE tenant_id=t AND location_id=l AND order_id=o;
 IF n<>11 THEN RAISE EXCEPTION 'event count mismatch'; END IF;
 SELECT count(*) INTO n FROM electronics_service.part_movement WHERE tenant_id=t AND location_id=l AND order_id=o;
 IF n<>1 THEN RAISE EXCEPTION 'movement count mismatch'; END IF;
 result:=electronics_service.order_status(t,l,c,o);
 IF result->>'status'<>'closed' THEN RAISE EXCEPTION 'status read failed'; END IF;
 denied:=false;
 BEGIN PERFORM electronics_service.order_status(t,l,stranger,o); EXCEPTION WHEN insufficient_privilege THEN denied:=true; END;
 IF NOT denied THEN RAISE EXCEPTION 'cross tenant read accepted'; END IF;
 UPDATE electronics_service.membership SET revoked_at=clock_timestamp() WHERE tenant_id=t AND location_id=l AND actor_id=c;
 denied:=false;
 BEGIN PERFORM electronics_service.order_status(t,l,c,o); EXCEPTION WHEN insufficient_privilege THEN denied:=true; END;
 IF NOT denied THEN RAISE EXCEPTION 'revoked principal accepted'; END IF;
 RAISE NOTICE 'GEN-SVC-004 acceptance assertions passed';
END;
$test$;
ROLLBACK;
