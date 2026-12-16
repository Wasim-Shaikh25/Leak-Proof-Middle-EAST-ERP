# Leak Proof App – Full Specification

**Owner:** Leak-Proof Pumps & Seals ME (UAE) · **Version:** 1.0 (December 2026) · **Status:** in production use


> Markdown conversion of the product specification PDF (*Leak Proof App – Full Specification*, version 1.0, December 2026). Headings, tables, requirements, workflows and the API reference from that PDF are kept below.


This document describes what the Leak Proof App does, how each module works, the rules behind statuses and numbers, the data it stores, and how the code is organised. A new developer should be able to run, change and extend the app from this document alone.

---

## 1. Purpose and scope

The Leak Proof App is the company's single business system for mechanical-seal repair, new-seal supply and manufacturing. One app covers the whole order cycle:

**Enquiry → Quotation → Customer PO / LOI (OA) → Production planning → Purchase & Store → Production (repair or manufacture) → Ready for dispatch → Delivery note → Tax invoice**, with analysis and reminders on top.

Main goals:

- One record per job, shared by every department, so nobody re-types data.
- Company-format documents (inspection report, completion report, test & warranty certificate, quotations, POs, delivery notes, invoices, JO sheet, registers) produced in Word and Excel with one click.
- Clear status of every enquiry, order, job, PO and stock item, with weekly pending-work reminders.
- Works on phones (inspection photos on the shop floor) and on office PCs.

---

## 2. Users, roles and access

### 2.1 Accounts

- Every person signs in with a **login ID and password** created by an admin (**Members & access**).
- The first person to open a new installation creates the **admin account**.
- Passwords are stored only as PBKDF2-SHA256 hashes (150 000 rounds, random salt). Five wrong attempts lock sign-in for 30–60 seconds.

### 2.2 Roles and rights (per member)

| Setting | Meaning |
|---|---|
| **Role** | `admin` (everything, including members) or `member`. |
| **Modules** | Sales, Production, Purchase, Store, Dispatch, Analysis. Each can be switched on or off. |
| **Reports this member can see** | `all` reports; `selected` reports ticked by the admin; or all reports for chosen `customer` names. Members always see reports they created. |
| **Create and edit** | Off = view only. |
| **See prices** | Shows the quotation tab, cost sheets and all amounts. |
| **Manager of** | Sales / Production / Purchase / Store / Dispatch manager. Managers approve revisions of locked documents in their module and see all enquiries. |
| **See every sales engineer's enquiries** | For coordinators. Without it, a sales user sees only enquiries where they are the sales engineer (or that they created), with their quotations, OAs and jobs. |
| **Download Word / Excel and back up** | Allows exports and backups. |
| **Delete reports** | Allows deleting jobs. |

### 2.3 Locks and approvals

- After a customer PO / LOI is received, the **quotation, repair cost sheet and inspection report** are locked. After dispatch, the **completion report and certificate** are locked. After a supplier PO is sent, the **PO** is locked.
- A user can **request a revision**. The module manager (or admin) unlocks it, and the request and approval are recorded.

---

## 3. End-to-end workflow

1. **Sales** records an **enquiry**: source (verbal, email or portal, with mandatory attachment for email/portal), branch, **sales engineer**, customer and lines.
   - Each line is either a **Repair** (existing seal) or **New supply** (new seal or product).
   - Every line becomes a **job** record shared with the other modules.
2. **Repair lines** go to Production. The seal is received, then the **inspection report** is prepared with components, findings, actions and photos.
3. **Sales** prepares the **quotation**:
   - Repair prices come from the inspection (or the repair cost sheet).
   - Supply lines are priced directly.
   - Part quotations can cover selected lines.
   - Export enquiries have no VAT and can carry packing & forwarding %.
4. The customer sends a **PO or LOI**. Sales records the **OA (order acceptance)** and ticks the lines it covers.
5. **Every ordered line goes to Production planning:**
   - **Repair jobs** get a production plan (activities, technician, due date) and their new spare parts are marked **in-house** or **outsourced**.
   - **New-supply lines** appear under **New orders**, where planning decides:
     - **Make in-house** creates a **manufacturing job** in the repair format: bill of materials, plan, completion report and test certificate.
     - **Outsource (buy)** sends the line to Store & Purchase.
6. **Purchase** turns requisitions into supplier POs (local or import) and sends them. **Store** receives goods, keeps stock and issues parts to jobs.
7. **Production** completes the work and fills in the **completion report** and **test & warranty certificate**. Pressing **Confirm: Seal tested** makes the job **Ready for dispatch**.
8. **Dispatch** makes the **delivery note** (several jobs of one customer can share one DN), then the **tax invoice**. Both can be sent to Tally.
9. **Analysis** shows figures for every module. The **Pending work** reminder lists what each person still has to do.

---

## 4. Modules in detail

### 4.1 Sales

- **Visit reports:** numbered visit records with customer, people met, purpose, discussion, opportunities, next action and follow-up date. They can be exported to Excel.
- **Enquiries:**
  - **Enquiry number:** ERP format, never repeated.
  - **Header:** date, branch, sales engineer (required), source and attachments, customer block and Leak Proof contact.
  - **Special note.**
  - **Lines:**
    - *Repair:* heading, description, tag, service, equipment make/model, seal make, seal type & API plan, size, qty.
    - *New supply:* heading, description, model/size, MOC, qty, UoM.
  - **Assignment:** inspection reports created directly in Production can be **assigned** to a new or existing enquiry.
- **Previous supplies:** for any product, shows earlier quotations and supplies, filtered by customer, to cross-check data and pricing. Supplier POs are visible to admins only.
- **Quotations:**
  - **Excel:** one main quotation per enquiry and any number of **part quotations** for selected lines, with revisions R0, R1 …
  - **Terms:** price basis, validity, warranty, delivery and payment.
  - **Totals:** VAT 5% for local quotations. Export quotations have no VAT and can add packing & forwarding %.
  - **Cost sheets:** repair-cost sheets and preference (cost/margin) sheets support pricing.
- **Customer PO / LOI (OA):**
  - **Record:** OA number, type (PO/LOI), customer PO number and date, received date, linked quotation, value, the lines covered, attachments and notes.
  - **On save:** the order is written onto each covered line's job.
  - **OA board:** shows every line's stage (inspection, production, purchase, store, ready/dispatched/invoiced).
- **Enquiry register (Excel):** one row per line with status, dates, numbers and values.
- **Visibility:**
  - Sales engineers see only their own enquiries.
  - Managers and admins see all.

### 4.2 Production

#### Jobs list

Searchable cards with JO number, customer, tag, status and counts.

#### Job tabs (repair)

1. **Seal inspection report:**
   - **Header and data sections:** report header, General data, Equipment data and Operating details.
   - **Components table:** section rows, position, description, MOC, qty, photos, observation, findings, action (Reuse / New / Lapping & reuse / Repair) and an in-scope tick. Rows can be **merged** for the Word report.
   - **Scope of work** is built from the table.
   - **History and GA drawing:** short history, plus a **GA drawing** (PDF up to 4 sheets, or an image) printed on the last page(s).
   - **Photos:** add from the camera or files, or **paste from the clipboard** (for example WhatsApp).
2. **Completion report:** completion details per component, "as assembled" photos and the test text.
3. **Test & warranty certificate:** test medium, pressure, duration, result, date and time, tested by, and the stamp.
4. **Production plan** (after PO/LOI):
   - **Plan details:** due date, planned start, target, technician, priority and notes.
   - **Activities:** each has responsible, planned date, status (Not started / In progress / Done / On hold) and actual date. Auto steps update themselves (inspection, spare parts, assembly, testing, QC, packing).
   - **New spare parts table:** sourcing in-house / outsourced, store issue, vendor / work ref. no. and status.
5. **Quotation / cost sheet** (with price rights).

#### Confirmation buttons

Each one is stamped with user and date:
- **Seal inspected**
- **Completion report prepared**
- **Seal tested** (this one enables **Ready for dispatch**)

#### Production planning

- **New orders:** new-supply lines waiting for **Make in-house / Outsource (buy)**. A decision can be changed until work or purchasing starts.
- **Job plans:** board of ordered jobs with due dates, current step, and states *Planned, On track, Behind plan, Overdue, Ready*. It exports to Excel.
- **Outsourced components:** every outsourced part across jobs with vendor, our PO, **vendor reference no.** (editable) and status. It exports to Excel.
- **In-house components:** every in-house part with raw-material issue, technician, **work ref. no.** and status. It exports to Excel.

#### Manufacturing job (new seal made in-house)

Created from **New orders**. It uses the repair format with these changes:
- **First tab is the Bill of materials (BOM).** It is pre-filled with the standard seal components: rotary face, stationary face, O-rings, springs, sleeve, gland, drive collar & set screws, gaskets.
- **Hidden fields:** findings and removal fields.
- **Plan steps:**
  - BOM & drawings (auto)
  - Components make / buy / issue
  - Machining & lapping
  - Assembly
  - Testing
  - QC
  - Packing
- **Word titles:** "New Mechanical Seal Manufacturing Report" and "… Completion Report".

#### Exports

- **Word:** inspection report, completion report and certificate. Letterhead and logo can be chosen per job.
- **JO sheet:** Excel.
- **Import:** an earlier inspection report (Word or PDF), or a JO sheet, can be imported into a job.
- **Find previous reports:** finds reports for the same tag or seal.

### 4.3 Purchase

- **Purchase requisitions (PR):**
  - *For order:* parts for jobs, raised from **Parts needed** or by hand.
  - *For stock.*
  - **Status:** Open → Part on PO → PO raised → Received, or Rejected / Closed.
- **Purchase orders:**
  - **Letterhead classic format.** **Local PO:** VAT 5%. **Import PO:** no VAT, any currency, dispatch through and destination.
  - **Packing & forwarding %** on both.
  - **Totals in words**, plus required-by date and terms.
  - **Status:** Draft → Sent → Part received → Received, or Cancelled.
  - **Tally:** each PO can be exported to **Tally Prime** individually, with an exchange rate for foreign currency.
- **Suppliers:** name, address, contacts, TRN and terms.

### 4.4 Store

- **Receive goods (GRN)** against open POs. This updates PO received quantities and stock.
- **Customer orders:** outsourced new-supply lines. Make a PO for what is not in stock, then mark each line **ready for dispatch**.
- **Stock list:** code, description, size, MOC, UoM, qty, minimum and location. Low-stock flag.
- **Stock in / out:** every movement, including issues to jobs.
- **Parts needed:** every new part of every running job, showing issued quantity, stock available and status. Store can **issue**, or **raise a PR** for what is short.

### 4.5 Dispatch

- **Ready to dispatch:** jobs Production marked ready. Tick several jobs of the same customer to put them on one DN.
- **Delivery note:**
  - **Letterhead format:** buyer (from the customer master), order reference, terms, through, destination and items.
  - **Linking:** the DN is linked to its jobs, and the jobs become *Dispatched*.
- **Tax invoice:**
  - **From a DN:** VAT 5% per line. **Export invoices:** no VAT, with packing & forwarding %.
  - **Payment and bank details:** payment terms → due date, and bank details.
  - **Tally:** invoices can be exported to Tally. Jobs become *Invoiced*.
- **Customers:** buyer name, address, emirate, country, TRN and place of supply.
- **Settings:** DN and invoice prefixes, bank details, declaration and P&F ledger.

### 4.6 Analysis

- **Separate reports** for Sales, Production, Purchase, Store and Dispatch.
- **Contents:** filters (period, branch, engineer, customer), tiles, charts and tables.
- **Drill-down:** clicking any tile lists the records behind it.
- **Prices:** amounts are shown only to users with price rights.

### 4.7 Pending work and weekly reminder

- **Where it shows:**
  - Each module button shows a red count of pending items. Click the count to see that module's list.
  - **Pending work (n)** in the account bar opens the full list.
  - The list opens automatically the first time a person opens the app in a new week.
- **What is pending:**
  - **Sales:** enquiries not yet ordered (own or all).
  - **Production:**
    - new orders awaiting make/buy
    - seals not inspected
    - ordered jobs not planned / behind / overdue
    - parts without sourcing
  - **Purchase:**
    - open PRs
    - draft POs
    - POs awaiting delivery (late first)
  - **Store:**
    - parts to issue
    - goods to receive
    - outsourced customer orders
    - low stock
  - **Dispatch:**
    - ready jobs without DN
    - dispatched but not invoiced
- **Detail:** each item shows its age in days (red after 14) and the next step, and links straight to the record.

### 4.8 Backup, restore and data folder

- **Backups:**
  - **ZIP backup** of everything, or of one job.
  - **Contents:** a folder per JO with its Word/Excel documents and photos, plus `App data (for restore)`.
  - **Restore:** brings back everything or selected jobs.
- **Live data folder** (standalone file in Chrome or Edge):
  - **What it holds:** all data saved live as files in a chosen folder (OneDrive, Google Drive or a network share).
  - **Layout:** one JSON file per record and photos as JPG.
  - **Sharing:** several PCs can share the folder and see each other's changes within seconds.
  - **Reports & Documents:** a sub-folder keeps up-to-date Word/Excel copies of every report and document.
- **Storage meter:** shows space used (admin).

---

## 5. Statuses, numbering and business rules

### 5.1 Job status (`regStatus`)

| Status | When |
|---|---|
| Enquiry | Line saved, nothing else yet |
| In Production | Repair line sent to production |
| Inspected | Production confirmed **Seal inspected** |
| Quoted | Quotation number given |
| PO Received / LOI Received | OA recorded for the line |
| Completed | Completion report filled (or supply delivered) |
| Ready for Dispatch | **Confirm: Seal tested** and **Ready for dispatch** pressed (supply: Store marked ready) |
| Dispatched | On a delivery note |
| Invoiced | On a tax invoice |

### 5.2 Enquiry status

**Enquiry → Inspected → Quoted → Part ordered / Ordered → Dispatched → Invoiced.** It is derived from the enquiry's lines, quotations and OAs.

### 5.3 New-supply route

| Route | Meaning |
|---|---|
| *(empty)* | Waiting for a decision in Production planning |
| `inhouse` | Manufacturing job |
| `out` | Store & Purchase |

Older orders that Store already handled count as `out`.

### 5.4 Document numbers

Numbers are claimed once in shared storage, so two people saving at the same moment never get the same one. `{yyyy}` is the current year.

| Document | Default format | Setting |
|---|---|---|
| Enquiry | `LP/ENQ/{yyyy}/001` | Sales settings |
| Quotation | `GS-LPAD-{yyyy}-001` (+ ` R1` revision) | Sales settings |
| OA | `LP/OA/{yyyy}/001` | Sales settings |
| Visit report | `LP/VR/{yyyy}/001` | Sales settings |
| Job (JO) | `JO-{yyyy}-001` | Sales settings |
| Purchase requisition | `LP/PR/{yyyy}/001` | fixed |
| Supplier PO | `LP-PO-{yyyy}-001` | fixed |
| Delivery note | `LPAD/{yyyy}/DN/001` | Dispatch settings |
| Tax invoice | `LPAD/{yyyy}/IN/001` | Dispatch settings |

### 5.5 Other rules

- **VAT:** 5% (UAE). Export enquiries, quotations and invoices have no VAT. Packing & forwarding is a % on the subtotal.
- **Dates** are stored as text `dd.mm.yyyy`; timestamps are stored as milliseconds.
- **Ready for dispatch** for repair and manufacturing jobs needs **Confirm: Seal tested**.
- **Component action "New"** makes a part appear in the production plan, Parts needed and PRs.

---

## 6. Documents produced

| Document | Format | From |
|---|---|---|
| Seal inspection report (with photos, scope, GA drawing) | Word | Production |
| Manufacturing report (BOM) | Word | Production (in-house jobs) |
| Completion report | Word | Production |
| Test cum warranty certificate | Word | Production |
| JO sheet | Excel | Production |
| Production plan, outsourced / in-house components | Excel | Production planning |
| Quotation (repair, supply, part, export) | Excel | Sales |
| Repair cost sheet / preference sheet | Excel | Sales / Production |
| Enquiry register, visit register, OA status | Excel | Sales |
| Purchase order (local / import) | Excel (letterhead) + Tally XML | Purchase |
| Stock list | Excel | Store |
| Delivery note, tax invoice | Excel (letterhead) + Tally XML | Dispatch |
| Analysis exports | Excel | Analysis |

Every export first opens a **preview**; the user then saves it. Word and Excel files are generated in the browser (JSZip + OOXML templates).

---

## 7. Data model

All data is stored as **JSON documents grouped in collections**. Every document has an `id` (text). Field names below are the exact JSON keys.

### 7.1 Collections

| Collection | One document = | Key fields |
|---|---|---|
| `jobs` | one job (repair, supply or manufacturing line) | see 7.2 |
| `enquiries` | one enquiry | `enqNo, date, source, srcFrom, srcRef, attachments[], branch, engineer, export, customer{name,location,ref,contact,mobile,email,designation,agreement}, lp{name,mobile,email}, note, lines[], createdBy, createdAt, updatedAt` |
| `equotes` | one sales quotation | `enqId, quoteNo, rev, part, lineIds[], date, validity, currency, contactPerson, contactNo, fromName, fromPhone, fromEmail, trn, heading, lines{lineId:{price,…}}, tPrice, tValidity, tWarranty, tDelivery, tPayment, pfPct` (export / no VAT comes from the enquiry's `export` flag) |
| `orders` | one OA (customer PO / LOI) | `oaNo, oaDate, type(PO/LOI), poNo, poDate, recvDate, enqId, enqNo, customer, quoteNo, value, lineIds[], jobIds[], attachments[], notes` |
| `visits` | one visit report | `vrNo, date, customer, location, met, visitedBy, purpose, discussion, opportunities, nextAction, followUp, attachments[]` |
| `stock` | one stock item | `code, desc, size, moc, uom, qty, min, location, tallyName` |
| `stockmoves` | one stock movement | `type(in/out), itemId, qty, date, jobId, partId, ref, by` |
| `pos` | one supplier PO | `poNo, date, kind(local/import), supplier{name,address,trn,…}, currency, fxRate, items[{itemId,code,desc,size,moc,uom,qty,rate,job,recvd}], pfPct, through, destination, reqDate, terms, status(Draft/Sent/Cancelled), tallyAt` |
| `prs` | one purchase requisition | `prNo, type(order/stock), date, reqBy, notes, items[{itemId,code,desc,size,moc,uom,qty,job,partKey,remarks,poId}], rejected, closed, by, byId` |
| `suppliers` | one supplier | `name, address, contact, phone, email, trn, terms` |
| `dns` | one delivery note | `dnNo, date, buyer{name,address,emirate,country,trn,place}, orderNo, orderDate, otherRef, supplierRef, payTerms, through, destination, delTerms, dispDoc, items[{title,lines,qty,uom,rate,vat,jobId,jobNo}], jobIds[], notes` |
| `invoices` | one tax invoice | as DN plus `invNo, dnId, dnNo, dnDate, dueDate, pfPct, export, tallyAt` |
| `customers` | one dispatch customer | `name, address, emirate, country, trn, place` |
| `settings` | `sales` and `dispatch` settings | prefixes, branches, engineers, bank details, declaration, ledgers |
| `members` | one user | `name, loginId, role, active, access{scope,jobs[],customers[],edit,prices,exports,del,modules{…},mgr{…},allEnq}, salt, hash, createdAt` |
| `numbers` | one issued document number | `no, by, at` |

### 7.2 Job document (`jobs`)

| Key | Content |
|---|---|
| `v` | data version (3) |
| `kind` | `repair` or `supply` |
| `origin` | `sales` when created from an enquiry |
| `route` | supply only: `inhouse` / `out` |
| `enq` | `{id, no, line, source}` link to the enquiry line |
| `hdr` | report header `{preparedBy, place, date}` |
| `gen` | General data: `jobNo, sealReceivedDate, customerName, locationPlant, customerRef, poNo, lp*/cu* contacts, inspectionDate, customerRep` |
| `eqp` | Equipment data: `equipMake, sealMake, equipModel, sealType, apiPlan, equipType, equipSrNo, shaftSize, sealSize, tagNo, sealDrawingNo, noOfSeals, service, sealCode, removalDate, sealMaterialCode, hours, sealPosition, reasonRemoval, rpm` |
| `op` | Operating details: `fluid, temp, dischargePressure, sg, suctionPressure, viscosity, stuffingBoxPressure, vaporPressure` |
| `comps[]` | components / BOM rows: `{id, kind(part/sec), name, posNo, moc, qty, obs, findings, action, photos[], inScope, merge, done{text,photos[]}}` |
| `history` | short history text |
| `ga` | GA drawing `{name, pages[]}` |
| `done` | completion report fields (`completionDate`, …) |
| `cert` | test certificate `{medium, pressure, duration, result, dateTime, testedBy, stamp, …}` |
| `quote` | repair quotation / cost sheet fields |
| `supply` | supply items `{items[{desc,model,moc,uom,qty,price}], deliveredDate, dnNo}` |
| `order` | `{type, no, date, oaNo}` written by the OA |
| `plan` | `{due, start, target, tech, priority, notes, steps[{id,key,name,who,planned,actual,status,note}], parts{compId:{src(inhouse/out), st, stDate, vref}}}` |
| `confirm` | `{insp, done, test}` each `{at, date, by}` |
| `ready` / `dispatch` / `invoice` | `{at, date, by}` / `{dnId, dnNo, date}` / `{invId, invNo, date}` |
| `createdBy, createdAt, updatedAt` | audit fields |

Photos are **references**: a file id (server), an asset id (Claude), `fdp-…` (data folder) or a `data:` URL (browser-only mode).

---

## 8. Architecture

### 8.1 Front end

- **Technology:** one single-page application in plain JavaScript. There is no framework and no build dependencies; it runs in any modern browser, on phone or PC.
- **Libraries:** JSZip (CDN) builds Word and Excel files. Fonts are Barlow and Barlow Condensed.
- **Source:** `frontend/src/` holds the HTML shell, one stylesheet and **50 ordered JavaScript modules** (`frontend/src/js/order.json`).
- **Build:** `frontend/build.mjs` joins the modules into one closure and outputs:
  - `dist/leak-proof-app.html`: one self-contained file. It runs in a browser on its own, inside Claude, or with a live data folder.
  - `dist/server/index.html`: the same app plus `server-adapter.js`, served by the back end.
- **Extension pattern:** later features extend earlier ones by **wrapping functions** (`renderJob = (f => function(){ … f() … })(renderJob)`). Each module begins with a `/* ---------- Title ---------- */` header saying what it adds.

### 8.2 Storage modes

The app talks to storage through two small interfaces:

- **`db`:**
  - `collection(name).onSnapshot(cb)` returns every document and pushes live updates.
  - `doc('coll/id').set(data)` saves a document; `.delete()` removes it.
  - `.acquire()` claims a document number.
- **`assets`:** `upload(blob) → {id, url}`, `delete(id)` and `list()`.

| Mode | Where data lives | Used when |
|---|---|---|
| **Own server** (recommended) | PostgreSQL + file folder on the company server | `dist/server/index.html` served by the back end |
| Claude artifact | Claude's shared database and asset store | Opened inside Claude |
| Browser only | `localStorage` of one browser | File opened on its own |
| Live data folder | JSON + JPG files in a chosen folder, synced by OneDrive etc. | Browser-only mode with a folder connected |

### 8.3 Back end (own server)

- **Runtime:** Node.js 20+ with Express. It serves the built front end, the REST API, live updates (Server-Sent Events) and files.
- **Authentication:**
  - Sign-in uses an **HttpOnly, SameSite=Strict session cookie**. Sessions are stored hashed in the database: 30 days with "keep me signed in", otherwise 12 hours.
  - Passwords are verified on the server. Browsers never receive password hashes; members carry only a fingerprint, so a password change signs other devices out.
- **Permissions enforced on the server:**
  - Reading requires being signed in.
  - Writing requires **Create and edit**.
  - Members can be managed only by admins.
  - The first admin can be created only while no members exist.
- **Other features:** cross-site write blocking, a login rate limit and an audit log of every create, update and delete.

### 8.4 Database

- **Engine:** PostgreSQL 14+. There is **one table per collection** with `id`, `data jsonb`, `created_by`, `updated_by`, `created_at` and `updated_at`.
- **Generated columns:** frequently used fields are generated columns that are always in step with the JSON, for example `jobs.job_no, customer, tag_no, oa_no` or `pos.po_no, supplier`.
- **Other tables:** `members`, `sessions`, `files`, `numbers`, `audit_log` and `schema_version`.
- **Reporting views:** `v_jobs`, `v_job_components`, `v_enquiries`, `v_enquiry_lines`, `v_po_lines`, `v_invoice_lines` and `v_stock`, plus the helpers `lp_date()` and `lp_num()`.

---

## 9. API reference (own server)

All paths start with `/api`; bodies are JSON unless noted. Errors return `{error}` with HTTP status 400, 401 (not signed in), 403 (no right), 404, 409, 413 or 429.

| Method & path | Who | Purpose |
|---|---|---|
| `GET /health` | anyone | `{ok:true, version}` — `version` is read from `backend/package.json` |
| `GET /auth/status` | anyone | `{hasMembers, me}` |
| `POST /setup` | anyone, only while no members exist | Body: member record with `hash` and `salt`. Creates the first admin and signs in. |
| `POST /auth/login` | anyone | `{loginId, password, keep}` → `{me}` and sets the session cookie |
| `POST /auth/logout` | signed in | ends the session |
| `POST /auth/password` | signed in | `{oldPassword, newPassword}` → `{me}` and signs out other sessions |
| `GET /events` | signed in | Server-Sent Events, each message `{c, op:'put'/'del', id, data}` |
| `GET /c/members` | signed in | all members (no hashes) |
| `PUT /c/members/:id` | admin | Create or update a member. Send `hash` and `salt` to set a new password; a `fp:` hash keeps the old one. |
| `DELETE /c/members/:id` | admin | delete member |
| `GET /c/:collection` | signed in | `[{id, data}]` |
| `GET /c/:collection/:id` | signed in | `{id, data}` |
| `PUT /c/:collection/:id` | can edit | Upsert. Body is the document. Broadcast to everyone. |
| `DELETE /c/:collection/:id` | can edit | delete and broadcast |
| `POST /numbers/:id/claim` | can edit | `{claimed: true/false}`, atomic |
| `POST /files` | can edit | Raw body (any type, up to `MAX_UPLOAD_MB`) → `{id, url:'/_blob/<id>', sizeBytes, contentType}` |
| `DELETE /files/:id` | can edit | delete file |
| `GET /files/usage` | signed in | `{files, bytes}` |
| `GET /_blob/:id` | signed in (cookie) | file bytes |
| `GET /export` | admin | full JSON export of every collection |

Collections: `jobs, enquiries, equotes, orders, visits, stock, stockmoves, pos, prs, suppliers, dns, invoices, customers, settings, numbers`.

---

## 10. Installation and operation

### 10.1 Quick start with Docker

```bash
docker compose up -d          # PostgreSQL + app on port 8080
# open http://<server>:8080 → create the admin account → Members & access → add the team
```

Before the first start, change the database password in `docker-compose.yml`. Put the site behind HTTPS (for example Caddy, Nginx or a cloud load balancer) and set `COOKIE_SECURE=true`.

### 10.2 Without Docker

```bash
# 1. database
createuser leakproof -P && createdb -O leakproof leakproof
# 2. front end
cd frontend && node build.mjs
# 3. back end
cd ../backend && cp .env.example .env    # edit DATABASE_URL etc.
npm install && npm start                  # tables are created automatically
```

### 10.3 Day-to-day operation

- **Backups:**
  - Back up the PostgreSQL database (`pg_dump leakproof`) and the `FILES_DIR` folder daily.
  - In-app ZIP backups and `npm run export` give extra copies.
- **Admin password lost:** `npm run reset-admin -- <loginId> <newPassword>`.
- **Moving data from the Claude version:**
  1. In the old app, run **Backup & restore → ZIP backup**.
  2. Sign in to the new server as admin and run **Restore** with the ZIP. Records and photos are uploaded through the normal API.
- **Upgrades:**
  1. Replace the front-end source and run `node build.mjs`.
  2. Restart the back end.
  3. `schema.sql` is safe to re-run.

---

## 11. Developer guide

### 11.1 Repository layout

```
frontend/
  src/index.html            HTML shell (header, dialogs, file pickers)
  src/styles/app.css        all styles (light and dark themes)
  src/js/order.json         load order of the modules
  src/js/NN-*.js            app modules (see 11.2)
  src/js/assets/*.js        embedded logo and Excel templates (base64)
  src/server-adapter.js     connects the app to the back end (own-server build only)
  build.mjs                 build → dist/
backend/
  src/server.js             Express app, static files, error handling
  src/routes.js             REST API, files, number claims, export
  src/auth.js               passwords, sessions, permissions
  src/realtime.js           Server-Sent Events
  src/db.js, src/config.js  PostgreSQL pool, settings (.env)
  scripts/                  migrate, reset-admin, export-json
database/
  schema.sql                tables, generated columns, indexes
  views.sql                 reporting views and helpers
docs/SPECIFICATION.md       this document
docker-compose.yml, backend/Dockerfile
```

### 11.2 Front-end modules (in load order)

| # | Module | What it holds |
|---|---|---|
| 01 | Core | constants, report sections, `norm()` data normaliser, helpers, logo |
| 02–06 | Storage, home, report view, photos, Word export | job editing and the Word report generator |
| 07–09 | JO sheet, quotation, enquiry register | Excel generators and templates |
| 10–11 | Backup & restore, import | ZIP backup, Word/PDF import |
| 12 | Accounts | login, members, access rights |
| 13–16 | Modules, store, storage meter, folder backup | module bar, store screens |
| 17 | Purchase | PRs, POs, suppliers, Tally |
| 18 | Dispatch | DN, invoices, customers, Tally |
| 19 | Sales | visits, enquiries, quotations, OA |
| 20 | Production planning | plan, activities, parts |
| 21–22 | Analysis, summary cards | figures and drill-downs |
| 23–24 | Import / previous reports, export preview | |
| 25–27 | Sales quotation, repair cost sheet, purchase/store analysis | |
| 28–31 | Previous supplies, PO letterhead, DN/invoice letterhead, export VAT and P&F | |
| 32–35 | GA drawing, unassigned reports, part quotations, paste photos | |
| 36–38 | Live data folder, certificate in backup, Word/Excel copies in folder | |
| 39–40 | Component registers, make-or-buy and manufacturing jobs | |
| 41–42 | Own enquiries, weekly pending work | |
| 42z | Own-server hooks | sign-in, password, setup through the API |
| 43 | Start | chooses the storage mode and loads data |

### 11.3 How to add a feature

1. **Write the module.** Add `NN-my-feature.js` next to the others and list it in `order.json` before `43-start.js`. Start it with a `/* ---------- My feature ---------- */` header.
2. **Change behaviour by wrapping existing functions**, for example `renderHome=(f=>function(){const r=f.apply(this,arguments); /* add */ return r})(renderHome)`. Avoid editing older modules unless necessary.
3. **New data:**
   - **Inside an existing document:** add fields to it. `norm()` keeps unknown fields.
   - **New collection:**
     1. Add a table in `schema.sql` (copy an existing one).
     2. Add the name to `COLLECTIONS` in `backend/src/config.js`.
     3. Subscribe to it with `db.collection('x').onSnapshot` in `43-start.js`.
     4. Add it to the local store (`slsAll`).
4. **Rebuild** with `node build.mjs` and test both `dist/leak-proof-app.html` and the server build.

### 11.4 Testing

- **End to end:** Playwright scripts drive the real app. Covered:
  - first-admin setup
  - sign-in, wrong password and session restore
  - job creation and photo upload
  - members and password change
  - live updates between two browsers
- **Database checks:** the scripts also query PostgreSQL.
- **Build check:** the standalone build must equal the previous released file when the own-server hooks module is left out.

---

## 12. Known limits and recommended next steps

- **Visibility filtering happens in the app.** Which jobs and enquiries a member may see is decided in the app; the server enforces sign-in and write rights. Before giving outside parties access, add row-level filters in `routes.js` (scope, customers, own enquiries, prices).
- **Reminders appear only inside the app.** Email or WhatsApp reminders can be added on the server: a daily job reading the same pending rules from the database.
- **Dates are stored as text** (`dd.mm.yyyy`). Use `lp_date()` in SQL.
- **Large photos are compressed in the browser** (about 1800 px, JPEG 82%) before upload.
- **Possible next steps:**
  - server-side PDF generation
  - email sending of quotations and invoices
  - a customer portal
  - direct Tally ODBC integration
