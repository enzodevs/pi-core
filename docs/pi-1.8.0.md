# Pi 1.8.0 reconciliation

All four Pi development pins advance from 1.7.0 to 1.8.0. The 1.x peer ranges and Node >=22.19.0 requirement stay unchanged. The lockfile picks up Pi’s `cross-spawn` 7.1.2 and `minimatch` 11.0.9 security updates.

- **Terminal input:** Pi’s dialogs now decode printable keys sent as Kitty CSI-u or xterm `modifyOtherKeys`. The sudo password prompt and the background-process, image-clipboard and skill-manager panel shortcuts handle their own input, so they use the Pi decoder too. Password entry still accepts plain Unicode text and rejects unrecognized control sequences.
- **Breaking changes:** No extension spawns a shell from `getShellConfig()`, opens sessions with `SessionManager.open()`, or selects the renamed OpenRouter image API. `session-title` cancels on `session_before_tree`; it does not consume the changed summary entries.
- **File autocomplete:** Pi now protects leading-dash queries passed to `fd`. The pi-core provider ranks indexed project filenames in memory rather than passing the query as a command-line option, so it needs no corresponding patch.
