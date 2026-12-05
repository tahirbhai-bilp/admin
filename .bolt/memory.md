# Project memory

## Product intent & audience

- Internal-facing admin dashboard for managing one-time access secrets/codes (redeemable, single-use).
- Two-tier admin model: **master** admin (full control, read/write/delete all secrets, manage admins) and **normal** admins (create and view only their own secret records; cannot update/delete).
- Secrets stored hashed in Firestore `secrets` collection, keyed by hash; docs carry `used`, `createdAt`, `usedAt`, `createdByUid`, `batchId`.
- `admins` collection keyed by UID with `role` ('master' | 'admin'), `active`, `email`; `config/system` doc acts as a one-time initialization flag (never deletable, blocks re-setup).
- Legacy secret records may lack `createdByUid`; master treats them as visible/redeemable legacy data.
- Normal admin creation happens in-app via an **Admin Management** screen (master-only): add by Gmail address + temp password (≥8 chars), no Firebase console needed. Creating an admin signs the master's session out (Firebase behavior); must re-sign in afterward.
- Admins can be disabled (Access column → Disable) to lock out immediately without deleting their secrets. Normal admin limit: up to 20 unused secrets.

## Brand personality & voice

- Security-first, trust-oriented tooling tone; guidance in responses is practical and operational (deploy steps, indexes, trade-offs).

## Visual design & UX direction

- Left-menu navigation; Admin Management screen with "Add Normal Admin" action (top right) and a table showing per-admin Access controls (Disable).
- Dashboard includes filtered/sorted secret lists (per-admin + date + status) — implies table/list UI with compound Firestore indexes (`firestore.indexes.json` in project).
- First-run setup flow exists: gated by absence of `config/system`; must be unrecoverable after init.
- Built with Vite + React (JSX, Tailwind, lucide-react, `@/` alias per `.bolt/prompt`).

## Decisions, constraints & rationale

- Role enforcement lives entirely in Firestore security rules reading the `admins` collection server-side; roles never trusted from the client. Disabled (`active == false`) admins are locked out immediately.
- Rules deny-by-default; `admins` and `config` deletes blocked (`allow delete: if false`) to preserve integrity.
- Client-stamped `createdByUid` on secret creation is validated by rules (must equal `request.auth.uid`, `used == false`, `usedAt == null`); normal admins can only read secrets they created.
- Known gap: "no generating while you have unused secrets" rule can't be enforced in Firestore rules — enforced app-side via pre-write count check; Cloud Function suggested as future hardening.
- Deployment path chosen: paste rules in Firebase console; indexes deployable via `firebase deploy --only firestore:indexes` or one-click console links.
- Current `firestore.rules` in project is the corrected authoritative version.

## Open questions & assumptions

- Is client-side pre-write count check sufficient, or will a Cloud Function be added to enforce the unused-secret limit server-side?
- Redeem/redeem-verification flow: who/how marks secrets as used (currently master-only update) — external system or another UI?
- No data model yet for batches beyond a `batchId` field; batch-level management UI/behavior unclear.
- Whether legacy records without `createdByUid` should be reassigned to admins or left master-only.
- Temp passwords for new admins are set by the master at creation time — is there a need for password reset / forced change on first login?