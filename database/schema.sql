-- =====================================================================
--  Leak Proof App – PostgreSQL schema (version 1)
--  Every business record is stored as one JSON document (column `data`),
--  exactly as the front end reads and writes it. Frequently used fields are
--  exposed as GENERATED columns (read-only, always in step with `data`) so
--  they can be indexed, searched and reported on with plain SQL.
--  Safe to run more than once.
-- =====================================================================

CREATE TABLE IF NOT EXISTS schema_version (version int PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now());

-- ---------- people & security -------------------------------------------------
CREATE TABLE IF NOT EXISTS members (
  id          text PRIMARY KEY,                       -- e.g. "m1k3x9..."
  login_id    text NOT NULL,                          -- what the person types to sign in
  name        text NOT NULL DEFAULT '',
  role        text NOT NULL DEFAULT 'member' CHECK (role IN ('admin','member')),
  active      boolean NOT NULL DEFAULT true,
  pw_hash     text,                                   -- PBKDF2-SHA256, 150 000 rounds, 32 bytes, hex
  pw_salt     text,                                   -- hex text, used as UTF-8 bytes
  data        jsonb NOT NULL DEFAULT '{}'::jsonb,     -- the full member record (access rights etc.), without hash/salt
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS members_login_id_uq ON members (lower(login_id));

CREATE TABLE IF NOT EXISTS sessions (
  token_hash  text PRIMARY KEY,                       -- SHA-256 of the cookie value
  member_id   text NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  expires_at  timestamptz NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  user_agent  text
);
CREATE INDEX IF NOT EXISTS sessions_member_idx ON sessions (member_id);

-- ---------- uploaded files (photos, GA drawings, enquiry attachments) ----------
CREATE TABLE IF NOT EXISTS files (
  id            text PRIMARY KEY,                     -- referenced from documents as the photo / attachment "ref"
  content_type  text NOT NULL DEFAULT 'application/octet-stream',
  size_bytes    bigint NOT NULL DEFAULT 0,
  storage_path  text NOT NULL,                        -- relative to FILES_DIR
  created_by    text,
  created_at    timestamptz NOT NULL DEFAULT now()
);

-- ---------- audit trail -------------------------------------------------------
CREATE TABLE IF NOT EXISTS audit_log (
  id          bigserial PRIMARY KEY,
  at          timestamptz NOT NULL DEFAULT now(),
  member_id   text,
  member_name text,
  collection  text NOT NULL,
  doc_id      text NOT NULL,
  action      text NOT NULL CHECK (action IN ('create','update','delete'))
);
CREATE INDEX IF NOT EXISTS audit_doc_idx ON audit_log (collection, doc_id);

-- ---------- business documents ------------------------------------------------
-- Common columns: id, data, created_by, updated_by, created_at, updated_at.

-- Production / sales job: inspection report, completion report, test certificate,
-- repair cost sheet, production plan, dispatch flags. kind = repair | supply.
CREATE TABLE IF NOT EXISTS jobs (
  id text PRIMARY KEY, data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by text, updated_by text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  job_no      text GENERATED ALWAYS AS (data->'gen'->>'jobNo') STORED,
  kind        text GENERATED ALWAYS AS (coalesce(data->>'kind','repair')) STORED,
  route       text GENERATED ALWAYS AS (data->>'route') STORED,             -- supply lines: inhouse | out
  customer    text GENERATED ALWAYS AS (data->'gen'->>'customerName') STORED,
  tag_no      text GENERATED ALWAYS AS (data->'eqp'->>'tagNo') STORED,
  oa_no       text GENERATED ALWAYS AS (data->'order'->>'oaNo') STORED,
  order_no    text GENERATED ALWAYS AS (data->'order'->>'no') STORED,
  enquiry_id  text GENERATED ALWAYS AS (data->'enq'->>'id') STORED
);
CREATE INDEX IF NOT EXISTS jobs_job_no_idx ON jobs (job_no);
CREATE INDEX IF NOT EXISTS jobs_customer_idx ON jobs (lower(customer));
CREATE INDEX IF NOT EXISTS jobs_oa_idx ON jobs (oa_no);
CREATE INDEX IF NOT EXISTS jobs_enquiry_idx ON jobs (enquiry_id);

CREATE TABLE IF NOT EXISTS enquiries (
  id text PRIMARY KEY, data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by text, updated_by text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  enq_no      text GENERATED ALWAYS AS (data->>'enqNo') STORED,
  enq_date    text GENERATED ALWAYS AS (data->>'date') STORED,               -- dd.mm.yyyy
  branch      text GENERATED ALWAYS AS (data->>'branch') STORED,
  engineer    text GENERATED ALWAYS AS (data->>'engineer') STORED,
  customer    text GENERATED ALWAYS AS (data->'customer'->>'name') STORED,
  source      text GENERATED ALWAYS AS (data->>'source') STORED            -- verbal | email | portal
);
CREATE INDEX IF NOT EXISTS enquiries_no_idx ON enquiries (enq_no);
CREATE INDEX IF NOT EXISTS enquiries_engineer_idx ON enquiries (lower(engineer));

CREATE TABLE IF NOT EXISTS equotes (                                       -- sales quotations (main + part quotations)
  id text PRIMARY KEY, data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by text, updated_by text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  quote_no    text GENERATED ALWAYS AS (data->>'quoteNo') STORED,
  enquiry_id  text GENERATED ALWAYS AS (data->>'enqId') STORED
);
CREATE INDEX IF NOT EXISTS equotes_enq_idx ON equotes (enquiry_id);

CREATE TABLE IF NOT EXISTS orders (                                        -- customer PO / LOI = order acceptance (OA)
  id text PRIMARY KEY, data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by text, updated_by text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  oa_no       text GENERATED ALWAYS AS (data->>'oaNo') STORED,
  order_type  text GENERATED ALWAYS AS (data->>'type') STORED,               -- PO | LOI
  order_no    text GENERATED ALWAYS AS (data->>'poNo') STORED,              -- customer's PO / LOI number
  customer    text GENERATED ALWAYS AS (data->>'customer') STORED,
  enquiry_id  text GENERATED ALWAYS AS (data->>'enqId') STORED
);
CREATE INDEX IF NOT EXISTS orders_enq_idx ON orders (enquiry_id);

CREATE TABLE IF NOT EXISTS visits (                                        -- customer visit reports
  id text PRIMARY KEY, data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by text, updated_by text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  vr_no       text GENERATED ALWAYS AS (data->>'vrNo') STORED,
  customer    text GENERATED ALWAYS AS (data->>'customer') STORED,
  visited_by  text GENERATED ALWAYS AS (data->>'visitedBy') STORED
);

CREATE TABLE IF NOT EXISTS stock (                                         -- stock list (items)
  id text PRIMARY KEY, data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by text, updated_by text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  code        text GENERATED ALWAYS AS (data->>'code') STORED,
  description text GENERATED ALWAYS AS (data->>'desc') STORED,
  moc         text GENERATED ALWAYS AS (data->>'moc') STORED
);

CREATE TABLE IF NOT EXISTS stockmoves (                                    -- stock in / out (issues to jobs, receipts)
  id text PRIMARY KEY, data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by text, updated_by text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  move_type   text GENERATED ALWAYS AS (data->>'type') STORED,               -- in | out
  item_id     text GENERATED ALWAYS AS (data->>'itemId') STORED,
  job_id      text GENERATED ALWAYS AS (data->>'jobId') STORED
);
CREATE INDEX IF NOT EXISTS stockmoves_item_idx ON stockmoves (item_id);

CREATE TABLE IF NOT EXISTS pos (                                           -- supplier purchase orders
  id text PRIMARY KEY, data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by text, updated_by text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  po_no       text GENERATED ALWAYS AS (data->>'poNo') STORED,
  po_date     text GENERATED ALWAYS AS (data->>'date') STORED,
  supplier    text GENERATED ALWAYS AS (data->'supplier'->>'name') STORED,
  currency    text GENERATED ALWAYS AS (coalesce(data->>'currency','AED')) STORED,
  status      text GENERATED ALWAYS AS (data->>'status') STORED
);

CREATE TABLE IF NOT EXISTS prs (                                           -- purchase requisitions
  id text PRIMARY KEY, data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by text, updated_by text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  pr_no       text GENERATED ALWAYS AS (data->>'prNo') STORED,
  pr_type     text GENERATED ALWAYS AS (data->>'type') STORED                -- stock | order
);

CREATE TABLE IF NOT EXISTS suppliers (
  id text PRIMARY KEY, data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by text, updated_by text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  name        text GENERATED ALWAYS AS (data->>'name') STORED
);

CREATE TABLE IF NOT EXISTS dns (                                           -- delivery notes
  id text PRIMARY KEY, data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by text, updated_by text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  dn_no       text GENERATED ALWAYS AS (data->>'dnNo') STORED,
  dn_date     text GENERATED ALWAYS AS (data->>'date') STORED,
  buyer       text GENERATED ALWAYS AS (data->'buyer'->>'name') STORED
);

CREATE TABLE IF NOT EXISTS invoices (                                      -- tax invoices
  id text PRIMARY KEY, data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by text, updated_by text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  inv_no      text GENERATED ALWAYS AS (data->>'invNo') STORED,
  inv_date    text GENERATED ALWAYS AS (data->>'date') STORED,
  buyer       text GENERATED ALWAYS AS (data->'buyer'->>'name') STORED,
  dn_no       text GENERATED ALWAYS AS (data->>'dnNo') STORED
);

CREATE TABLE IF NOT EXISTS customers (                                     -- dispatch customer master (buyer address, TRN)
  id text PRIMARY KEY, data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by text, updated_by text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  name        text GENERATED ALWAYS AS (data->>'name') STORED
);

CREATE TABLE IF NOT EXISTS settings (                                      -- ids: "sales", "dispatch"
  id text PRIMARY KEY, data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by text, updated_by text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS numbers (                                       -- every document number ever issued, so none repeats
  id text PRIMARY KEY, data jsonb NOT NULL DEFAULT '{}'::jsonb,            -- data: { no, by, at }
  created_by text, updated_by text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO schema_version (version) VALUES (1) ON CONFLICT DO NOTHING;
