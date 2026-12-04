# Project memory

## Product intent & audience

- Internal-facing admin dashboard for managing one-time access secrets/codes (redeemable, single-use).
- Two-tier admin model: **master** admin (full control, read/write/delete all secrets, manage admins) and **normal** admins (create and view only their own secret records; cannot update/delete).
- Secrets stored hashed in Firestore `secrets` collection, keyed by hash; docs carry `used`, `createdAt`, `usedAt`, `createdByUid`, `batchId`.
- `admins` collection keyed by UID with `role` ('master' | 'admin'), `active`, `email`; `config/system` doc acts as a one-time initialization flag (never deletable, blocks re-setup).
- Legacy secret records may lack `createdByUid`; master treats them as visible/redeemable legacy data.

## Brand personality & voice

- Security-first, trust-oriented tooling tone; guidance in responses is practical and operational (deploy steps, indexes, trade-offs).

## Visual design & UX direction

- Dashboard includes filtered/sorted secret lists (per-admin + date + status) — implies table/list UI with compound Firestore indexes (`firestore.indexes.json` in project).
- First-run setup flow exists: gated by absence of `config/system`; must be unrecoverable after init.
- Built with Vite + React (JSX, Tailwind, lucide-react, `@/` alias per `.bolt/prompt`).

## Decisions, constraints & rationale

- Role enforcement lives entirely in Firestore security rules reading the `admins` collection server-side; roles never trusted from the client. Disabled (`active == false`) admins are locked out immediately.
- Rules deny-by-default (`match /{document=**}: allow read, write: if false`); `admins` and `config` deletes blocked (`allow delete: if false`) to preserve integrity.
- Client-stamped `createdByUid` on secret creation is validated by rules (must equal `request.auth.uid`, `used == false`, `usedAt == null`); normal admins can only read secrets they created.
- Known gap: "no generating while you have unused secrets" rule can't be enforced in Firestore rules (needs per-user count) — currently enforced app-side via pre-write count check; Cloud Function suggested as future hardening.
- Deployment path chosen: paste rules in Firebase console; indexes deployable via `firebase deploy --only firestore:indexes` or one-click console links.
- Prior rules version had a flawed clause; current `firestore.rules` in project is the corrected authoritative version.

## Open questions & assumptions

- Is client-side pre-write count check sufficient, or will a Cloud Function be added to enforce the unused-secret limit server-side?
- Redeem/redeem-verification flow: who/how marks secrets as used (currently master-only update) — is redemption done by an external system or another UI?
- No data model yet for batches beyond a `batchId` field; batch-level management UI/behavior unclear.
- Whether legacy records without `createdByUid` should be reassigned to admins or left master-only.