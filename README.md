<div align="center">
  <img src="assets/mark.svg" width="72" alt="MuseCAN mark">
  <h1>MuseCAN Studio</h1>
  <p><strong>Your Tesla, understood.</strong><br>A bilingual owner console and CAN analysis workspace you can run on your own computer.</p>
  <p><a href="https://elsa-is-my-muse.github.io/muse-can/">Try the demo</a> · <a href="README.zh-CN.md">简体中文</a> · <a href="docs/tesla.en.md">Connect your Tesla</a> · <a href="https://github.com/Elsa-is-My-Muse/muse-can/releases">Download</a></p>
  <p><a href="https://github.com/Elsa-is-My-Muse/muse-can/actions/workflows/ci.yml"><img src="https://github.com/Elsa-is-My-Muse/muse-can/actions/workflows/ci.yml/badge.svg" alt="CI"></a> <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-50785b" alt="MIT license"></a> <img src="https://img.shields.io/badge/EN%20%2F%20%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-ready-50785b" alt="English and Simplified Chinese"></p>
</div>

![MuseCAN Tesla console, showing a simulated vehicle](assets/screenshots/tesla-console.png)

MuseCAN brings everyday Tesla controls and developer tools into one original workspace. Start with a simulated car, connect an owner-authorized Tesla through the official Fleet API, or inspect a recording without uploading it anywhere.

Created and maintained by **[Elsa-is-My-Muse](https://github.com/Elsa-is-My-Muse)**. This is an independent project with its own UI, decoder, bridge and tests. The projects that informed it are credited in [Sources & acknowledgments](docs/sources.md).

**v0.1.0 is a preview.** Offline and simulated workflows are tested. Live commands use Tesla's official signing proxy, but compatibility with a real vehicle has **not yet been validated**. The public demo never contacts a car. Owner authorization and separate Tesla developer setup are required for live use.

## What you can do

| Workspace | Available in this release |
| --- | --- |
| Tesla console | Lock/unlock, flash lights, honk horn, wake, start/stop climate, set temperature, start/stop charging, set charge limit, open/close the charge port |
| Vehicle state | Read battery, charge limit, cabin temperature, charging and lock state on demand; choose an authorized vehicle |
| CAN explorer | Import candump or supported SavvyCAN/Flipper CSV recordings and a matching DBC; bind a dictionary to a channel; plot and filter signals |
| Telemetry | Plot numeric fields from normalized JSONL or the supported Fleet Telemetry JSON payload subset |
| Export | Decoded CSV and a session report with file SHA-256 hashes, bus binding, clock selection and import issues |
| Languages | English and Simplified Chinese across the app, getting started and architecture guides |

All browser assets are bundled. There is no frontend build, account service, analytics or external font. The optional Python bridge uses the standard library. Official Tesla access and the external command proxy have their own setup requirements.

## Try it in a minute

**Without installing anything:** [open the public demo](https://elsa-is-my-muse.github.io/muse-can/), or download the release ZIP and double-click `index.html`. Explore the simulated Tesla, then open **CAN explorer → Load sample**. The sample describes a fictional desk sensor, so it is safe to share and easy to understand.

**With the local bridge:** install Python 3.10+, open a terminal in this directory, and run:

```sh
python bridge/server.py
```

Open `http://127.0.0.1:8765` and select **Connect local bridge**. This still runs a simulation; no Tesla credentials are needed.

**With your Tesla:** follow the [English setup guide](docs/tesla.en.md) or [中文接入指南](docs/tesla.zh-CN.md). Register an application, obtain owner consent and the appropriate scopes, pair a virtual key, run Tesla's HTTPS command proxy, then start MuseCAN with `--live`. Credentials remain in the local bridge process. MuseCAN does not implement OAuth login or token renewal in this release. Tesla may bill Fleet API use.

## Explore a recording

1. Open **CAN explorer** and import a `.log`, supported `.csv`, or `.jsonl` file.
2. For raw CAN frames, add a DBC that matches your vehicle, bus and firmware context.
3. Confirm the channel, CSV timestamp unit and clock origin. Recorder channel numbers are labels, not a universal vehicle bus map.
4. Select a signal, inspect the trace and import observations, then export CSV and the session report.

![CAN explorer using the synthetic desk sensor sample](assets/screenshots/can-explorer.png)

Supported DBC features include signed integers, Intel/Motorola bit order, scaling, value descriptions, simple multiplexing and aligned IEEE floats. The browser preserves large integer raw values as strings. It reports unsupported extended multiplexing and malformed inputs explicitly. See the [format boundaries](docs/architecture.en.md#formats-and-limits) before importing a new recorder format.

## For developers

No `npm install` is needed for the core checks. Use Node.js 20+ and Python 3.10+:

```sh
npm run check
npm test
python -m unittest discover -s tests -p "test_*.py" -v
python tools/check_project.py
```

The suite contains 22 decoder/parser tests and 15 bridge tests. Browser smoke checks cover offline use, both languages, imports, graphs, exports, mobile layout, loopback HTTP, live confirmations and rejected commands using mocks. Nothing in the suite sends commands to a car.

```sh
python -m pip install playwright==1.62.0
python -m playwright install chromium
python tools/smoke_ui.py
```

Decoder arithmetic was also compared with cantools 45.3.0 on generated payloads using three externally supplied Tesla dictionaries: 5,671 matching numeric values. This checks decoding math, **not** the meaning or validity of signals on a vehicle. The optional [differential tool](tools/verify_dbc.py) accepts your own DBC files; no vehicle dictionaries are bundled.

Read the [architecture](docs/architecture.en.md), [contribution guide](CONTRIBUTING.md), [change log](CHANGELOG.md) and [source review](docs/sources.md).

## Next useful steps

- Publish owner-verified command compatibility reports with vehicle, firmware, region and proxy versions.
- Add an OAuth onboarding and refresh flow with a clear local credential store.
- Add documented recorder adapters and longer-recording performance improvements.
- Improve accessible keyboard interactions and expand telemetry field support.

Please open an issue with a reproducible use case. Stars help people find the project; verified behavior and useful contributions make it worth keeping.

MuseCAN is independent of Tesla, Inc. Vehicle access depends on Tesla's API, permissions, firmware and availability. This release covers the listed owner controls and offline analysis; it does not unlock paid driving features or modify driver monitoring. [MIT license](LICENSE).
