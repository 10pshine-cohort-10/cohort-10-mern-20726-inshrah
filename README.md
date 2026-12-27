# cohort-10-mern-20726-inshrah
Cohort 10 — MERN (NodeJS+ReactJS) assignment for Inshrah

## Deployment and rollback safeguards

The current dashboard uses `POST /api/notes/:id/trash` and requires the API to
confirm `operation: "trashed"`. It does not use the legacy
`DELETE /api/notes/:id` route, which permanently deletes the note for older
dashboard clients. Deploy the dashboard and API together; running the new
dashboard against an older API is intentionally unsupported and must surface
an API error rather than report a note as trashed.

Code rollback and database migration rollback are separate operations. Older
backend code does not filter `deleted_at` and can expose trashed rows as active.
Do not roll backend instances back to a version predating trash support while
any trashed notes exist. Drain and disable all old instances before enabling
the new API, and prevent automated rollback from restoring old instances.
This behavior cannot be made backward-compatible by the database migration
alone.

The down migrations refuse to remove trash-state columns while trashed notes
exist. Migration `0001` also refuses to remove `token_version` while a
password change has revoked sessions. Do not bypass these guards or manually
drop the columns; restore or preserve the affected data before considering a
database rollback.

The current backend checks each JWT's `tokenVersion` against the user's
database value on every authenticated request. Older backend instances do not
perform this check. Drain all older instances before password changes can be
made, and do not restore an older instance with the old `JWT_SECRET`. If an
older backend must be restored, rotate `JWT_SECRET` globally first and ensure
the previous secret is unavailable to every active or restorable instance.
This rotation invalidates all existing sessions; the system does not promise
password-session revocation across a rollback where older code or the previous
signing secret remains available.
