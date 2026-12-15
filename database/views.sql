-- =====================================================================
--  Leak Proof App – reporting views (read-only helpers for SQL / BI tools)
--  Dates inside documents are text "dd.mm.yyyy"; lp_date() turns them into DATE.
-- =====================================================================
-- Invalid calendar dates (for example 32.13.2026) match the shape but make to_date() throw,
-- which would fail every query on the reporting views. Return NULL instead.
CREATE OR REPLACE FUNCTION lp_date(t text) RETURNS date LANGUAGE plpgsql IMMUTABLE AS $$
BEGIN
  IF t IS NULL OR t !~ '^\d{1,2}[./-]\d{1,2}[./-]\d{4}$' THEN
    RETURN NULL;
  END IF;
  RETURN to_date(regexp_replace(t, '[/-]', '.', 'g'), 'DD.MM.YYYY');
EXCEPTION WHEN OTHERS THEN
  RETURN NULL;
END $$;
CREATE OR REPLACE FUNCTION lp_num(t text) RETURNS numeric LANGUAGE sql IMMUTABLE AS
$$ SELECT CASE WHEN replace(coalesce(t,''),',','') ~ '^-?\d+(\.\d+)?$' THEN replace(t,',','')::numeric END $$;

CREATE OR REPLACE VIEW v_jobs AS
SELECT id, job_no, kind, route, customer, tag_no, oa_no, order_no, enquiry_id,
       data->'order'->>'type'                    AS order_type,
       lp_date(data->'order'->>'date')           AS order_date,
       lp_date(data->'gen'->>'inspectionDate')   AS inspection_date,
       (data->'confirm'->>'test') IS NOT NULL    AS tested,
       (data->'ready'->>'at') IS NOT NULL        AS ready_for_dispatch,
       data->'dispatch'->>'dnNo'                 AS dn_no,
       data->'invoice'->>'invNo'                 AS inv_no,
       data->'plan'->>'due'                      AS plan_due,
       created_at, updated_at
FROM jobs;

CREATE OR REPLACE VIEW v_job_components AS                                 -- inspection report / BOM rows
SELECT j.id AS job_id, j.job_no, c->>'posNo' AS pos_no, c->>'name' AS component, c->>'moc' AS moc,
       lp_num(c->>'qty') AS qty, c->>'findings' AS findings, c->>'action' AS action,
       j.data->'plan'->'parts'->(c->>'id')->>'src' AS sourcing,           -- inhouse | out
       j.data->'plan'->'parts'->(c->>'id')->>'vref' AS vendor_ref
FROM jobs j CROSS JOIN LATERAL jsonb_array_elements(coalesce(j.data->'comps','[]'::jsonb)) c
WHERE c->>'kind' = 'part';

CREATE OR REPLACE VIEW v_enquiries AS
SELECT id, enq_no, lp_date(enq_date) AS enq_date, branch, engineer, customer, source,
       jsonb_array_length(coalesce(data->'lines','[]'::jsonb)) AS line_count, created_at, updated_at
FROM enquiries;

CREATE OR REPLACE VIEW v_enquiry_lines AS
SELECT e.id AS enquiry_id, e.enq_no, e.customer, e.engineer, l->>'id' AS line_id, l->>'type' AS line_type,                -- repair | supply
      
       l->>'head' AS heading, l->>'desc' AS description, l->>'tag' AS tag_no, coalesce(l->>'model',l->>'sealSize') AS model, l->>'moc' AS moc, lp_num(l->>'qty') AS qty, l->>'jobId' AS job_id
FROM enquiries e CROSS JOIN LATERAL jsonb_array_elements(coalesce(e.data->'lines','[]'::jsonb)) l;

CREATE OR REPLACE VIEW v_po_lines AS
SELECT p.id AS po_id, p.po_no, lp_date(p.po_date) AS po_date, p.supplier, p.currency, i->>'code' AS code,
       i->>'desc' AS description, i->>'moc' AS moc, lp_num(i->>'qty') AS qty, lp_num(i->>'rate') AS rate,
       lp_num(i->>'recvd') AS received, coalesce(i->>'job', p.data->>'jobNo') AS job_ref
FROM pos p CROSS JOIN LATERAL jsonb_array_elements(coalesce(p.data->'items','[]'::jsonb)) i;

CREATE OR REPLACE VIEW v_invoice_lines AS
SELECT v.id AS invoice_id, v.inv_no, lp_date(v.inv_date) AS inv_date, v.buyer, v.dn_no,
       i->>'title' AS item, i->>'jobNo' AS job_no, lp_num(i->>'qty') AS qty, i->>'uom' AS uom, lp_num(i->>'rate') AS rate, lp_num(i->>'vat') AS vat_pct
FROM invoices v CROSS JOIN LATERAL jsonb_array_elements(coalesce(v.data->'items','[]'::jsonb)) i;

CREATE OR REPLACE VIEW v_stock AS
SELECT id, code, description, moc, data->>'size' AS size, data->>'uom' AS uom,
       lp_num(data->>'qty') AS qty, lp_num(data->>'min') AS min_qty, data->>'location' AS location
FROM stock;
