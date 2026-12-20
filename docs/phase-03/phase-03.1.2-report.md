# Phase 03.1.2 — Public Repository Migration & Second Rattle Validation

## Status

Repository publication is authorized and the security/licensing preparation is underway. The second coordinate validation has **not yet been triggered**. This report will be updated with the actual run outcome after exactly one approved manual run.

## Decisions and preparation

- The project owner selected Apache-2.0 for RattleLab.
- The project owner supplied the GitHub noreply address from account settings. It matches the public account ID and login format for `kacmazm`.
- The fine-grained PAT previously pasted into chat was confirmed revoked and replaced in the `RATTLE_ARTIFACT_TOKEN` secret. Its replacement was not accessed.
- A mode-restricted Git bundle of the original four-commit history is preserved outside the repository until local cleanup is explicitly chosen. Its SHA-256 is recorded in restricted local execution notes.
- The root Apache-2.0 license, project notice, third-party dependency inventory, README license section and package license metadata are prepared locally.
- `LICENSE` matches the pinned upstream repository's complete Apache-2.0 license text byte-for-byte. `NOTICE` distinguishes RattleLab from Anthropic's separately owned Rattle/AnTT. `THIRD_PARTY_NOTICES.md` lists exact locked npm and Rust dependency versions and declared licenses (290 npm entries and 47 Rust packages; no unknown entries).
- The prior Rattle diagnostic artifact was deleted remotely in Phase 03.1.1; the run and original compiler artifact remain intact.
- The current GitHub identity was verified as `kacmazm`; the RattleLab repository is still private at the pre-push gate. The previously exposed PAT was confirmed revoked and replaced by the user; the replacement secret was never read.
- The validation workflow remains manual-only, uses the standard `ubuntu-24.04` runner, has a 30-minute limit and read-only repository permission, verifies the saved compiler and pinned upstream commit, and does not invoke `bootstrap.sh`.
- The workflow stages the coordinate crate in a temporary upstream checkout, measures dependency fetch separately, checks the proof-bearing library build before allowing runtime tests, records Bazel theorem/verdict actions when present, and samples runner CPU, memory, swap and temporary-filesystem usage every five seconds. It deletes only the verified ZIP and extracted compiler copies after installing the compiler at the upstream path; the original compiler archive on the Mac is unchanged.
- Local preflight: YAML parsed successfully; all nine embedded Bash blocks passed `bash -n`; build/runtime evidence validator regression scenarios passed for success, failed action/exit, missing theorem, and compiler hash mismatch; a synthetic diagnostic-sanitizer check redacted credentials in plain logs and JSON/JSONL. The staged-file scan found no credential values, personal paths or personal email. The initial scan false positive was an empty-secret guard, not a credential value.
- Frontend regression after Build Provenance edits: `npm test` passed (2 files, 16 tests), `npm run typecheck`, `npm run lint`, and `npm run build` passed. `pnpm` is not installed on this Mac; npm ran the repository's pinned scripts and lockfile dependencies.

## History rewrite

The repository-local Git author email is configured to the GitHub noreply address. The four-commit local `main` history rewrite is complete. The first attempts were safely refused while files were unstaged/staged; after a restricted local stash, the rewrite succeeded. No remote branch has been changed yet.

All four old-to-new mappings are recorded below. Verification confirmed each commit retains the same tree ID, message, author and committer names, and author and committer timestamps. Every rewritten author and committer email equals the GitHub noreply address supplied from account settings. No personal email remains in reachable `main` history. The historical coordinate run remains associated with its original pre-rewrite source hash.

| Original commit | Rewritten commit |
|---|---|
| `d7573d8c5d5f7f320c363d020cbc2f7637acf8b7` | `cad193f0be5ab5d140e80299f5c2f51733e7953a` |
| `9ad1b425ccd658c8925bb4cbab54ac766955f94f` | `a6c56feaf5a4cbcc8e66aedec0133bcbb1dc917a` |
| `64951752cf2ab4d86c7f39aa8174a55cf7ebf0f8` | `d1c69dcfaf2de2357fb60a1f49454fef86e94466` |
| `b8611b52a23323b4768ac26a798ab2befc511f4f` | `0cf52877c1fb201f5181fcc6562e86ccbe540c23` |

## Publication and run evidence

No push, visibility change, or second workflow run has occurred yet. The first run remains recorded in [Phase 03.1](phase-03.1-report.md) and [Phase 03.1.1](phase-03.1.1-report.md). The original artifact expires on 2026-12-27; the verified local archive is retained. Until durable remote storage is explicitly approved, future runner work must retrieve the pinned artifact from `kacmazm/rattle-bootstrap` before expiration or use an independently approved storage source. No compiler binaries are included in this repository.
