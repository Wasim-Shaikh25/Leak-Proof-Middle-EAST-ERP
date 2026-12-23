# Changelog

## 1.0.5 — 2026-12-23

- `GET /api/health` returns the version from `backend/package.json`.
- The server build shows that version in the footer, for example `v1.0.5`.
- A `vX.Y.Z` tag creates a GitHub Release with auto-generated notes. The tag must match `package.json`.

## 1.0.4 — 2026-12-22

- Backup and restore guide for the staging and production databases, file volumes, and Coolify data.

## 1.0.3 — 2026-12-18

- Staging and production hostnames moved to `staging-abudhabi-erp.lpe.app` and `abudhabi-erp.lpe.app`.

## 1.0.2 — 2026-12-18

- Deploy pins the tag's commit SHA so each release gets its own image name.

## 1.0.1 — 2026-12-18

- Manual Deploy workflow for a chosen tag, to staging or production.

## 1.0.0 — 2026-12-18

First tagged release of the Leak Proof App for Leak-Proof Pumps & Seals ME. One system covers the order cycle from enquiry through invoice.

- **Sales.** Visit reports, enquiries with ERP numbers, quotations and part quotations (revisions), customer PO / LOI (order acceptance), and export quotations with no VAT and optional packing & forwarding.
- **Production.** Inspection reports with photos, completion reports, test & warranty certificates, production planning, in-house or outsourced parts, and manufacturing jobs for lines made in-house.
- **Purchase and Store.** Requisitions, supplier purchase orders, TallyPrime import and export, stock, receipts, and issues to jobs.
- **Dispatch.** Delivery notes and tax invoices on the company letterhead, with customers and Tally export.
- **Analysis.** Figures for each module, and a pending-work reminder for what is still open.
- **Accounts.** Login ID and password, admin and member roles, and per-person modules, prices, exports, and which records they can see.
- **Own server.** Node.js and Express API, PostgreSQL, live updates, and photo and file storage. The same app also builds as one HTML file for browser-only use.
