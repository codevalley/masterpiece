# LS03B Home-button investigation — 2026-11-16

Target: owner's QA43LS03BAKLXL (2022, 43-inch), device-confirmed firmware
T-PTMUABC-1720.7, Tizen 6.5.0, ARMv7. This is not the upstream LS03D target.

## Actions and results

The owner requested a native Home override after installing Gallery Home.
Only compatibility reads were performed. No Home/startup setter, router package,
root operation, security-policy change or reboot command was executed.

1. Read the repository's reference helper, separate 2020 profile and compatibility
   reports. The reference runner is guarded for a different model; it was not run
   or modified. The 2020 profile also targets different firmware.
2. Confirmed model through the TV's local identification API. Ordinary SDB `id`
   produced no useful response.
3. Prepared a separate private read-only probe using the published SDK-user
   package-argument transport. It checks the exact model before staging. Later
   probes also checked UID and exact firmware before reading native tools.
4. The probe executed as UID 901 (SDK), not root. Firmware and architecture were
   confirmed. Runtime inventory contains .NET versions through 3.1.3, not the
   reference helper's .NET 6. Runtime inventory does not prove helper activation.
5. Saved typed vconf getter output privately. Home/startup strings name Samsung
   Home; boot-backup names a different app. These are distinct settings and must
   not be conflated with the native operation assignment.
6. Inspected the TV's aul_test diagnostic binary locally to identify getter usage.
   Direct SDB pull of the system path was refused. The authorized SDK-user read
   transport returned its bytes for offline analysis. A first transfer exceeded
   the diagnostic output limit; the bound was adjusted for the known file size.
7. Ran only this native getter:

```sh
/usr/bin/aul_test get_default_app 'http://tizen.org/appcontrol/operation/main' '' ''
```

It printed `result: (null)` and `test failed`, with process exit 255. This wrapper
result does not establish the exact native error code or distinguish no default
from a failed/unsupported getter invocation. No setter was called.

## Decision

Do not apply the reference override. Its baseline validation requires a nonempty
native Home app and it has no empty/absent-default restore implementation. Replacing
an unknown original operation with Samsung's app ID would not be exact restoration.
The saved vconf values alone are therefore an incomplete recovery baseline.

Before proceeding, a separate firmware-specific getter probe must establish the
native return code, null/absence semantics and any user-context requirements. Then
review the exact reset/removal API for the observed state, prepare guarded Home-only
apply and restore tools, and preserve a complete baseline independently of temporary
SDK storage. A native restore test and physical remote checks are required before
retaining any assignment. Do not silently include startup changes: the user's
request was for the Home button.

No ready-to-run apply/restore commands are supplied because the necessary contract
is unresolved. Owner approval cannot substitute for missing recovery semantics.

## Evidence and recovery material

Private diagnostics and inspection scripts: `.local/native-home-ls03b/`.
Initial inventory/settings output: `initial-inspect-output.txt`.
Native getter output: `home-operation-query.txt`.
These are inspection receipts, **not** a complete validated rollback snapshot.
The installed Gallery Home and Samsung's Home/startup configuration were left intact.

Published comparisons:
- https://github.com/nthnclrk/CleanFrame/issues/1 — same-generation LS03B report;
  maintainer says no verified route and documents empty-original restoration limits.
- https://github.com/nthnclrk/CleanFrame/pull/15 — a different Tizen 6.5 AU8000 had
  a successful shell-based experiment. That does not establish this Frame's contract.

The probe stages temporary scripts and the published transport creates temporary
marker directories. It installs no resident helper. There is no verified independent
recovery transport if SDB becomes unavailable.

## Follow-up — 2026-11-17

A new read-only helper targeting .NET Core 3.1 ran successfully on the TV, with
exact firmware/UID/architecture guards. Both `app_operation_get_current_app` and
`aul_get_default_app` using an operation-only in-memory bundle returned **0** and
**com.samsung.tv.csfs**. The owner operation table contains the matching main row;
there is no matching system row and no SDK-user database. SQLite reads were opened
read-only. Thus the earlier aul_test wrapper result is not evidence of an absent
Home default. Its precise null/empty URI/MIME behavior has not been proved.

The initial decision above is superseded by this result: a concrete nonempty
original can now be captured. A create-once complete baseline has been saved
privately, including all operation rows and typed settings. Native library hashes
were recorded. A separate Home-only helper is prepared with exact guards,
pre-apply baseline matching, post-apply side-effect checks and guarded restoration.
Only its query/capture modes have run on the TV. Offline policy tests passed.
Neither native apply nor rollback has yet been verified on-device.

The proposed change is only the main operation assignment to the owner's existing
launcher. Startup is not intentionally changed. If the setter unexpectedly changes
captured settings, the helper attempts restoration of their exact original values.
Unknown operation-table changes cause recovery to stop rather than guess.

Private review and resolved commands: `.local/native-home-ls03b/REVIEW.md`.
Application remains pending explicit approval of the prepared trial and rollback.
The prior upstream reference guards remain intact.

## Trial, rollback and retained assignment — 2026-11-17

The owner approved the trial. The first apply refused a stale boot-backup value
before writing; a separate current baseline was captured and backed up without
replacing the earlier snapshot. Home-only apply/readback then passed, and the
owner physically confirmed Home opened Gallery Home.

Restore from the independent recovery kit matched the complete trial baseline,
including all operation rows and typed settings. **The physical Home key initially
did nothing; the owner restarted the TV and then confirmed Samsung Home worked.**
Thus physical rollback required a restart in this test. A successful native
readback is not sufficient evidence of an immediately functioning Home key.

At the owner's request, a new post-restart baseline was preserved and the mapping
was reapplied. Readback points to Gallery Home; captured startup/vconf settings
are unchanged. The current private runner is `home-enabled.py` with
`enabled-original-20261117.json`, also backed up outside the project. Earlier
runners/snapshots remain historical and must not be substituted for this pair.
Physical confirmation after this reapply is pending.

The owner chose manual control instead of a Mac-assisted Settings toggle. The
web app has no implemented native override control; do not display a simulated
switch as native state. A future true toggle needs a separately reviewed helper
and verified readback, and must account for the observed restart requirement.
