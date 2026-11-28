# Pi 1.7.0 reconciliation

The four development pins advance from 1.6.1 to 1.7.0. Only Pi-family package versions changed in the lockfile. The compatible 1.x peer ranges and Node >=22.19.0 requirement are unchanged.

- **Install telemetry:** Pi removed install/update reporting and the `enableInstallTelemetry` setting. The offline RPC startup test no longer writes that setting; it still sets `PI_OFFLINE=1`. No extension used the removed accessors or environment variable. The transitive `pi-telemetry` package still supplies telemetry contracts; its presence is not install reporting.
- **Image generation:** Codemode now supports Radius and accepts optional aspect ratio and size for OpenRouter. This does not replace `generate_image`: that deferred tool uses the ChatGPT subscription and saves a PNG under the user's pi-core image directory. Use native codemode for supported provider models; no second provider wrapper is needed.
- **Terminal resume:** Pi handles the OSC 7577 resume command, including profile and tool restrictions. This restores a Pi session after a terminal restart; it does not replace `session_cwd`, which changes the tools' working directory within a session.
