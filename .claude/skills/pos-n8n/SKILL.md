---
name: pos-n8n
description: Cafe Brewm POS backend (n8n webhooks + Supabase main DB + n8n Data Table failover). Use when changing, debugging, testing or adding features to the POS/ledger backend, n8n workflows, Supabase tables, webhooks, or when the user asks for new POS features (inventory auto-deduct, end-of-day report, staff PIN, receipts, etc.).
---

# Cafe Brewm POS backend

Frontend: Vite/React in `src/` (PosApp.jsx = POS, LedgerDashboard.jsx = ledger at `/ledger.html`), deployed on Vercel.
Backend: n8n at `https://n8n.n8nserverhome.dpdns.org`; webhook base is `N8N_WEBHOOK_BASE` in `src/apiFetch.js` (override with `VITE_N8N_BASE_URL`).

## Secrets: never write them to the repo, memory or this file
The user pasted their n8n API key, Supabase DB password and Groq key in chat. They live only inside n8n (credential "Supabase (Cafe Brewm)", id `Dic8RHgCyJgeUz5D`; Groq key in the "Call Groq" node header). Ask the user for the n8n API key (header `X-N8N-API-KEY`) each session; the user was told to rotate all of them.

## Architecture
- **Main DB: Supabase Postgres** (project ref `jxmunrqsnzxyahfptkiz`, pooler `aws-0-ap-south-1.pooler.supabase.com:5432`, user `postgres.<ref>`). Tables: orders, customers, shifts, inventory, expenses (RLS on). Schema: `n8n/supabase-schema.sql`. `src_id` = id of the same row in the n8n Data Table.
- **Failover: n8n Data Tables** `pos_orders fs5gd1Bh8dGqu1fd`, `pos_customers tv1CtiN4HM6Z0lQ9`, `pos_shifts 4j15txQ3CA8J8oXH`, `pos_inventory 8jxkuKymWTBQDBiO`, `pos_expenses KUbINzSQsqrEx4n1`.
- **Reads**: Supabase first (pg node with `onError: continueErrorOutput`), error output falls back to the Data Table read. Both paths must emit the same camelCase fields (SQL aliases) so the shared "Shape ..." Code node works.
- **Writes**: Data Table first, then mirror to Supabase (`onError: continueRegularOutput`, never blocks the POS). `POS Supabase Sync` runs every 5 min and upserts + prunes Supabase from the Data Tables, healing anything missed while Supabase was down.
- Live orders are stamped with server time if within 2 min of it (device clock skew); older orders (offline queue) keep `placedAt`.

## n8n workflows (ids)
| Workflow | id | webhooks |
|---|---|---|
| POS Orders & Ledger | 9CMEOMLq8Bw4be51 | POST pos-order, GET pos-ledger-data |
| POS Staff Shifts | ItBCSxMxzBwC94JR | POST pos-clockin, POST pos-clockout, GET pos-shifts |
| POS Inventory | NiomnuBga6PoJkSI | GET/POST pos-inventory, POST pos-inventory-deduct (called by the order workflow) |
| POS Expenses | OlhcZH3hPoPVEf1a | GET/POST pos-expenses (`action: add|delete`) |
| POS Reset Data | PkgEQidN4UXBaUhK | POST pos-reset-data (clears both DBs) |
| POS Session Log | B5asj6P35UVwjpFa | POST pos-session-log (just acks) |
| POS AI Assistant (Groq) | 2btRj3IO6LikMhrP | POST ai-assistant (model openai/gpt-oss-120b) |
| POS History | LqMbB4O9enOwCncG | POST pos-history-log, GET pos-history, POST pos-history-mark |
| POS Products | BxcCwXzHRWtyWEmk | GET pos-products, POST pos-product-add, POST pos-product-delete |
| POS Staff Accounts | ueSQT9MoQ7MZvDfA | POST pos-staff (`action: login|register|password|list|add|reset|delete|disable|enable`; disabled accounts cannot log in or change password) |
| POS Shift Import | iFphMbPkmRwPFmt9 | POST pos-shift-import (`{shifts:[...]}`, restores closed shifts from a backup into the shifts table, skips duplicates by staffName+timeInTs) |
| POS Supabase Sync | IQ2uRQeLrssfZ6oa | schedule, 5 min |

JSON copies are in `n8n/` (gitignored). Unrelated workflows "Caloocan Urgent Bot" and "Realtime Location" belong to the user: do not touch.

## How to change a workflow
1. Edit the JSON in `n8n/` (or regenerate), then `PUT /api/v1/workflows/<id>` with only `name, nodes, connections, settings`, then `POST /api/v1/workflows/<id>/activate`.
2. New workflow: `POST /api/v1/workflows`. Data tables: `/api/v1/data-tables`.
3. Gotchas learned: `$env` is blocked in n8n (inline keys instead); Data Table reserved column names (`id, createdAt, updatedAt`); a node run with N input items runs N times (use `executeOnce` on get-all nodes); empty reads need `alwaysOutputData`; Cloudflare 403s the default Python user-agent (send a browser UA); `queryReplacement` must be an array expression; webhook paths only work when the workflow is Active.
4. Respond to webhooks with `{success, ...}`: the frontend relies on `success` (order rejected non-retryably if `success` is false).

## Inventory auto-deduct (added 2026-12-03)
- Recipes + low-stock rules live in `src/stock.js` (shared by POS and Ledger guide). Inventory names are free text; ingredients match by accepted aliases, unknown ones are ignored.
- POS blocks a product when stock left (minus the cart) is at/below `lowStockThreshold` or below the needed amount, and sends `stockUse: [{name, qty}]` with each order.
- `POS Orders & Ledger` forwards `stockUse` after the order is saved (Prepare/Send Stock Deduction -> `pos-inventory-deduct`), so duplicate resends never deduct twice. Deduct only updates existing rows (never creates), floors at 0.

- Stock items are a FIXED catalog (`STOCK_CATALOG` in `src/stock.js`): the Ledger only offers a dropdown (category/unit locked per item), quantity to add must be > 0, each row has Add and Delete. Delete = POST `pos-inventory-delete` {name} (Data Table + Supabase). Compute Quantity floors stock at 0.
- Payments: POS sends `paymentMethod` "Cash" or "E-Wallet"; Ledger normalizes legacy "cash" via `payLabel`. Staff tab splits each shift's sales into Cash / E-Wallet from the orders that staff rang up between clock in and out.

- History / undo: Ledger logs add/delete stock, add/delete expense and reset to Data Table `pos_history` (id n1QEyQuyapbpB8cE; workflow `POS History` LqMbB4O9enOwCncG: POST pos-history-log, GET pos-history, POST pos-history-mark). The History tab can Undo stock add/delete and expense add/delete by calling the normal endpoints with the reverse change, then marks the entry undone. History is not mirrored to Supabase and is not cleared by Reset Data. Quantity to add must be at least 0.001.

## Products, staff accounts, logo (added 2026-12-07)
- Data Tables `pos_products lQgtEW9PFPwyW958`, `pos_staff ttEEOOcpVb7aw48G` (also `pos_history n1QEyQuyapbpB8cE`): Data Table only, not mirrored to Supabase, not cleared by Reset Data.
- Custom products: added from Ledger > Products (optional picture, resized to <=480px JPEG data URL). POS id = 1000 + rowId, merged with built-in PRODUCTS and refreshed every 30s; recipe follows category (`PRODUCT_CATEGORIES`). Built-in "(Iced)" duplicates were removed (ids 58, 62).
- Staff auth: no passwords in the frontend any more. Client sends `staffHash(name, password)` (SHA-256, `src/hash.js`); n8n stores/verifies only hashes. Juan/Maria were seeded. POS login has Create account + Change password; Ledger > Accounts lets admin add/reset/delete. Offline login only on devices that signed in before (localStorage cache).
- Stock blocking: once inventory is loaded, an ingredient a recipe needs that is missing from the inventory (never added or deleted) disables the product. `inventory === null` = not loaded, nothing blocked.
- Logo: shared `src/BrandLogo.jsx` is used by POS and Ledger (login + header) so both crop the same.
- Test rule: use your own throwaway staff name/product, delete only rows you created by exact id/name; never resume or delete real shifts (see memory pos-testing-safety).

## Testing
Hit the production webhooks with an end-to-end script (clock in, orders incl. duplicate resend and apostrophes, shift totals, clock out, inventory, expenses, reset) and check Supabase rows via pg8000 (`pip install pg8000` in a venv; connect with ssl verify off). Always finish with `pos-reset-data` and confirm both DBs are empty. The failover test (rename Supabase tables or pause the project) was NOT yet verified; the sandbox blocked renaming the user's tables, so ask first.

## Feature backlog the user may ask for
Receipts/print, inventory auto-deduct on order + low-stock alert, top sellers/peak hours charts, end-of-day report to Slack/email, customer loyalty, cash-drawer count per shift, void/refund with approver, per-staff PIN, menu editor. Recommended first: inventory auto-deduct, end-of-day report, per-staff PIN.

## Sizes, disable, backup (added 2026-12-10)
- `pos_products` has a `sizes` string column (JSON `[{label,price}]`); GET pos-products returns it parsed. Products with sizes use their own labels/prices in the POS (no Hot/Iced); price shown is the lowest.
- `pos_staff` has a boolean `disabled` column. Ledger > Accounts disables/reactivates (Delete was removed from the UI). POS login with a disabled account is refused and clears its offline cache.
- Ledger Reset Data downloads a PDF plus a JSON backup (`app: cafe-brewm-backup`); Import Backup restores orders (pos-order), missing stock (pos-inventory), expenses (pos-expenses) and shifts (pos-shift-import).
- Admin force log-out (Ledger > Staff) calls pos-clockout; the POS polls shifts every 10s, signs out and blocks orders once the shift is closed.
- Webhook delete by `rowId` with a missing id deletes nothing (id 0). Data Tables API row delete: `DELETE /data-tables/{id}/rows/delete?filter=<json>`.
