# Connect your Tesla

[English home](../README.md) · [中文](tesla.zh-CN.md)

This guide describes the live adapter implemented in v0.1.0. On-car compatibility is awaiting owner validation. The offline simulator and mocked HTTP contract tests do not establish vehicle compatibility.

## Start with the simulator

Run `python bridge/server.py`, open `http://127.0.0.1:8765`, and click **Connect local bridge**. The badge remains **DEMO**. No Tesla account, token or car is used. The public Pages site and double-clicked `index.html` also run the browser simulator.

Live controls are available only when the app is served by the local bridge and that bridge was explicitly started with `--live`. A failed live request is shown as failed or rejected; it does not become a simulated success.

## Prepare owner-authorized access

Follow Tesla's current documentation for the following external setup. MuseCAN does not provision a developer account, complete OAuth or pair keys for you.

1. [Register a Fleet API application](https://developer.tesla.com/docs/fleet-api/getting-started/what-is-fleet-api) with your own domain and redirect URI. Complete the required regional partner registration.
2. Review [authentication and scopes](https://developer.tesla.com/docs/fleet-api/authentication/overview). State reads need `vehicle_device_data`, general actions need `vehicle_cmds`, and charging actions need `vehicle_charging_cmds`. Request only the scopes you intend to use; missing permissions will cause requests to fail.
3. Obtain an owner-consented [third-party access token](https://developer.tesla.com/docs/fleet-api/authentication/third-party-tokens) for the correct [Fleet API region](https://developer.tesla.com/docs/fleet-api/getting-started/regions-countries). This release accepts that token from an environment variable and does not refresh it automatically.
4. Generate an application signing key and follow Tesla's [virtual-key developer guide](https://developer.tesla.com/docs/fleet-api/virtual-keys/developer-guide). Publish only the application **public** key at the required well-known URL on your registered domain; have the owner pair it using Tesla's documented flow. Keep the private key outside this repository.
5. Install and run the official [teslamotors/vehicle-command HTTPS proxy](https://github.com/teslamotors/vehicle-command). It owns signing and protocol details. Its application signing key is separate from its HTTPS server key.

Your application, Tesla account and vehicle must be eligible for the requested operations. Tesla's terms, billing and firmware requirements apply. [Vehicle command reference](https://developer.tesla.com/docs/fleet-api/endpoints/vehicle-commands).

## Run the official command proxy

Use the upstream installation instructions to obtain `tesla-http-proxy`. In a private configuration directory outside the checkout, prepare:

- The application signing private key paired to the car, here called `fleet-key.pem`.
- A localhost HTTPS certificate and its server private key, here `tls-cert.pem` and `tls-key.pem`.
- Its issuing CA certificate, or the self-signed certificate itself, to pass to MuseCAN as `TESLA_PROXY_CA`.

For local development, OpenSSL can create a self-signed certificate with the required hostname/IP subject alternative names:

```sh
openssl req -x509 -nodes -newkey ec -pkeyopt ec_paramgen_curve:secp384r1 -subj "/CN=localhost" -keyout tls-key.pem -out tls-cert.pem -days 365 -sha256 -addext "subjectAltName=DNS:localhost,IP:127.0.0.1" -addext "extendedKeyUsage=serverAuth" -addext "keyUsage=digitalSignature,keyCertSign"
tesla-http-proxy -host localhost -port 4443 -tls-key tls-key.pem -cert tls-cert.pem -key-file fleet-key.pem
```

This example assumes an OpenSSL installation with `-addext` support. The certificate establishes local TLS trust; it does not register your application or replace the paired application key. Leave the proxy listening on loopback. MuseCAN validates TLS and accepts only an HTTPS loopback proxy origin.

## Start MuseCAN in live mode

In a separate terminal at the MuseCAN project root, provide the token and configuration. The following snippets prompt for the token so it is not stored as a literal in shell history.

PowerShell:

```powershell
$teslaSecret = Read-Host 'Tesla access token' -AsSecureString
$teslaCredential = [System.Net.NetworkCredential]::new('', $teslaSecret)
$env:TESLA_ACCESS_TOKEN = $teslaCredential.Password
$env:TESLA_REGION = 'na'
$env:TESLA_COMMAND_PROXY = 'https://localhost:4443'
$env:TESLA_PROXY_CA = 'C:\private-tesla-config\tls-cert.pem'
python bridge/server.py --live
```

macOS / Linux (Bash):

```bash
read -r -s -p 'Tesla access token: ' TESLA_ACCESS_TOKEN; printf '\n'
export TESLA_ACCESS_TOKEN
export TESLA_REGION=na
export TESLA_COMMAND_PROXY=https://localhost:4443
export TESLA_PROXY_CA="$HOME/private-tesla-config/tls-cert.pem"
python3 bridge/server.py --live
```

Set `TESLA_REGION` to `na`, `eu` or `cn` according to the region for your application/token. MuseCAN uses that region for Fleet API reads; the official command proxy handles its own regional routing. Ensure the proxy is configured consistently with the upstream documentation.

The console prints its loopback address. Open it, click **Connect local bridge**, check the **LIVE** badge and selected vehicle, then refresh manually. Every live action opens a confirmation dialog. **No commands run on a schedule.** Selecting a vehicle or refreshing reads its state; reads may incur API charges. There is no periodic polling or automatic wake.

Stop the bridge with Ctrl+C. Remove `TESLA_ACCESS_TOKEN` from your shell environment when finished. After the token expires, obtain a fresh token and restart the bridge. v0.1.0 does not store or renew tokens for you.

## Controls and boundaries

| Group | Allowlisted commands |
| --- | --- |
| Access | `door_lock`, `door_unlock`, `flash_lights`, `honk_horn`, `wake_up` |
| Climate | `auto_conditioning_start`, `auto_conditioning_stop`, `set_temps` |
| Charging | `charge_start`, `charge_stop`, `set_charge_limit`, `charge_port_door_open`, `charge_port_door_close` |

The app deliberately limits charge targets to integer 50–100% and climate setpoints to 15–28 °C. These are MuseCAN input limits, not a statement of every vehicle's capabilities. A `result: false` response is displayed as **Rejected**, preserving the reason. An invalid/missing result is an error. Wake is a request; an offline vehicle may need time and another manual refresh.

Tokens stay in the local Python process. The browser receives normalized state, execution results and a local session nonce. The bridge binds only to `127.0.0.1`, checks Host/Origin and a per-session command header, restricts VINs to the authorized list and serializes live commands with a minimum two-second interval. It is intended for one trusted local desktop user. Do not expose the bridge through a tunnel or use it as a public multi-user server.

## If a request fails

| Symptom | Check |
| --- | --- |
| No authorized vehicles | Owner consent, application registration, token account and region |
| Unauthorized/forbidden | Token expiry, requested/granted scopes, paired key and vehicle permissions |
| Proxy TLS/reachability error | Proxy process, HTTPS origin, certificate SAN, CA path and validity |
| Vehicle unavailable | Wake manually if appropriate, wait for the car, then refresh |
| Rejected command | Reported Tesla reason and actual vehicle state, such as charging cable availability |
| Rate limit | Stop repeated requests and retry later; check Tesla's billing and rate limits |

For a compatibility report, include command, result, model/year, firmware, API region and proxy version. Remove VINs, tokens, private keys, precise locations and private recordings before sharing. See [CONTRIBUTING](../CONTRIBUTING.md).
