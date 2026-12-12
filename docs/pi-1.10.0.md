# Pi 1.10.0 reconciliation

The four Pi development packages move from 1.9.0 to 1.10.0. The 1.x peer ranges and Node >=22.19.0 requirement stay unchanged.

**Dependency security:** Pi 1.10.0 pins `minimatch` to 11.0.9. The development install overrides that pin to 11.0.12 for [GHSA-3924-r96c-gp9w](https://github.com/advisories/GHSA-3924-r96c-gp9w); drop the override when upgrading Pi to a release with a fixed pin. The lockfile also updates `ws` to 8.23.2 for [GHSA-37g9-w4hg-h9qr](https://github.com/advisories/GHSA-37g9-w4hg-h9qr). These changes do not patch separately installed Pi CLIs.

**Codemode:** Pi no longer uses `reachesTools` to predict which tools a script will call. Extensions that register tools on demand from a `tool_call` handler must declare a pending namespace instead. No pi-core extension uses that registration pattern, so no migration is needed. The local codemode suite exercises nested tool calls, including permission blocking, without calling a model.

**Models and prompts:** Pi now supplies GPT-6.3 Astra and fixes the model section seen by extensions after switching models. Neither change requires pi-core to register a model or rebuild that section itself.
