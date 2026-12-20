# Remote development workflow

This describes a minimal SSH workflow. It is a proposal only: no SSH host, account, or server has been configured. Keep the verification environment private and do not publish host details, logs, or proof artifacts.

## One-time local setup (after approval and provisioning)

Add a private host alias to the user's SSH config, for example:

```sshconfig
Host rattlelab-linux
    HostName <server-address>
    User <unprivileged-user>
    IdentityFile ~/.ssh/<dedicated-key>
    IdentitiesOnly yes
```

Use key authentication and restrict server ingress to SSH. Confirm the host fingerprint out of band. Keep the actual address and key out of this repository.

## Source synchronization

Keep RattleLab source under version control locally. A straightforward sync, excluding local dependencies/build outputs, can use `rsync` over SSH:

```sh
rsync -av \
  --exclude '.git/' --exclude 'node_modules/' --exclude '.next/' \
  ./ rattlelab-linux:~/work/rattlelab/
```

This command does not delete remote files. For a Rattle proof experiment, pin and record the upstream Rattle commit on the remote host and keep project changes in a separate directory or branch. Synchronize only source, specifications, and proof files needed for the experiment. Do not copy secrets or local environment files.

## Builds and verification

Run commands over SSH and save a separate log for each run:

```sh
ssh rattlelab-linux 'cd ~/src/rattle/rattle && git rev-parse HEAD && bazel run //tests/programs/cat'
```

For longer jobs, start an interactive SSH session or use an already-installed terminal multiplexer only if available; no extra service is required. Preserve command, commit, tool versions, timestamp, exit status, stdout/stderr, and whether the build had proofs enabled. Copy logs back with `scp`/`rsync` to a private local `artifacts/` directory, not a public website. Redact usernames and hostnames before committing any excerpts.

Proof result collection should retain the full verdict/diagnostic output and failing source revision. A passing runtime test is not proof evidence; record AnTT/Rattle proof-enabled command status separately. Do not rely on the mere presence of an output binary after a failed build; upstream warns old successful artifacts can remain.

## Comparable Rust and Rattle measurements

Build and run both implementations on the same remote host, with the same inputs, grid dimensions, compiler optimization intent, CPU allocation, and benchmark harness. Record CPU model, AVX2, OS/kernel, Rust toolchain, Rattle commit, Bazel/toolchain versions, proof status, cache state, and resource limits. Separate:

- clean build time and incremental build time;
- Rattle proof-check time;
- execution time and repeated-run distribution;
- memory and binary size.

Do not compare a local Mac Rust runtime against remote Linux Rattle runtime as a language comparison. Proof-enabled and unproved Rattle builds are distinct; never use an unproved build to support a verification claim. Benchmark runs should not share constrained resources with proof builds, and warm/cold cache conditions must be labeled.

Sources: [Rattle build/test behavior](https://github.com/anthropics/rattle/blob/main/rattle/README.md), [Rattle threat model](https://github.com/anthropics/rattle/blob/main/rattle/docs/THREAT_MODEL.md).
