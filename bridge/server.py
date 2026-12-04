"""MuseCAN loopback bridge. Python 3.10+, standard library only.

Demo: python bridge/server.py
Live: configure environment, then python bridge/server.py --live
Tesla command signing is delegated to Tesla's official vehicle-command proxy.
"""
from __future__ import annotations

import argparse
from dataclasses import dataclass, field
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import math
import os
from pathlib import Path
import re
import secrets
import ssl
import threading
import time
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit, unquote
from urllib.request import Request, build_opener, HTTPRedirectHandler, HTTPSHandler, ProxyHandler

ROOT = Path(__file__).resolve().parents[1]
REGIONS = {
    "na": "https://fleet-api.prd.na.vn.cloud.tesla.com",
    "eu": "https://fleet-api.prd.eu.vn.cloud.tesla.com",
    "cn": "https://fleet-api.prd.cn.vn.cloud.tesla.cn",
}
COMMANDS = {
    "door_lock", "door_unlock", "flash_lights", "honk_horn",
    "auto_conditioning_start", "auto_conditioning_stop", "set_temps",
    "charge_start", "charge_stop", "set_charge_limit",
    "charge_port_door_open", "charge_port_door_close", "wake_up",
}
DEMO_VIN = "MUSECAN-DEMO-001"


class APIError(Exception):
    def __init__(self, status: int, message: str):
        super().__init__(message)
        self.status = status


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


@dataclass
class Config:
    live: bool = False
    region: str = "na"
    token: str = field(default="", repr=False)
    proxy: str = "https://localhost:4443"
    ca_file: str | None = None

    def validate(self):
        if self.region not in REGIONS:
            raise ValueError("TESLA_REGION must be na, eu, or cn")
        if self.live:
            if not self.token or any(c in self.token for c in "\r\n"):
                raise ValueError("Set TESLA_ACCESS_TOKEN before starting --live")
            parsed = urlsplit(self.proxy)
            if parsed.scheme != "https" or parsed.hostname not in {"localhost", "127.0.0.1", "::1"} or parsed.username or parsed.password or parsed.path not in {"", "/"} or parsed.query or parsed.fragment:
                raise ValueError("TESLA_COMMAND_PROXY must be an HTTPS loopback origin")


class TeslaClient:
    def __init__(self, config: Config):
        self.config = config
        config.validate()
        self.command_lock = threading.Lock()
        self.vehicles: set[str] = set()
        self.last_command = 0.0
        self.demo = {
            "vin": DEMO_VIN, "display_name": "Muse · Model Y", "state": "online",
            "battery_level": 72, "charge_limit_soc": 80, "charging_state": "Stopped",
            "charger_power": 0, "inside_temp": 23.5, "outside_temp": 18.0,
            "driver_temp_setting": 21.0, "is_climate_on": False, "locked": True,
        }

    def request(self, path: str, payload=None, *, command=False):
        base = self.config.proxy.rstrip("/") if command else REGIONS[self.config.region]
        context = ssl.create_default_context(cafile=self.config.ca_file if command else None)
        opener = build_opener(ProxyHandler({}), HTTPSHandler(context=context), NoRedirect())
        body = None if payload is None else json.dumps(payload).encode("utf-8")
        request = Request(base + path, data=body, headers={
            "Authorization": "Bearer " + self.config.token,
            "Content-Type": "application/json", "User-Agent": "MuseCAN/0.1.0",
        })
        try:
            with opener.open(request, timeout=35) as response:
                result = json.loads(response.read(2_000_000))
                if not isinstance(result, dict):
                    raise APIError(502, "Unexpected JSON response from Tesla or command proxy")
                return result
        except HTTPError as error:
            # Do not reflect upstream bodies, request headers or tokens into the UI.
            reasons = {401: "Token expired or unauthorized", 403: "Scope, consent, or virtual-key access denied", 408: "Vehicle unavailable", 429: "Tesla rate limit reached; retry later"}
            raise APIError(502, reasons.get(error.code, f"Tesla or command proxy returned HTTP {error.code}")) from None
        except (URLError, TimeoutError, OSError, ValueError):
            raise APIError(502, "Unable to reach Tesla or verify the command proxy TLS certificate") from None

    def list_vehicles(self):
        if not self.config.live:
            return [{k: self.demo[k] for k in ("vin", "display_name", "state")}]
        result = self.request("/api/1/vehicles").get("response")
        if not isinstance(result, list):
            raise APIError(502, "Unexpected vehicle-list response")
        output = [{"vin": v["vin"], "display_name": v.get("display_name", "Tesla"), "state": v.get("state", "unknown")} for v in result if isinstance(v, dict) and re.fullmatch(r"[A-HJ-NPR-Z0-9]{17}", str(v.get("vin", "")))]
        self.vehicles = {v["vin"] for v in output}
        return output

    def validate_vehicle(self, vin):
        if not isinstance(vin, str) or vin not in (self.vehicles if self.config.live else {DEMO_VIN}):
            raise APIError(400, "Choose a vehicle from this session's authorized vehicle list")

    def state(self, vin):
        self.validate_vehicle(vin)
        if not self.config.live:
            return dict(self.demo)
        response = self.request(f"/api/1/vehicles/{vin}/vehicle_data?endpoints=charge_state%3Bclimate_state%3Bvehicle_state").get("response")
        if not isinstance(response, dict):
            raise APIError(502, "Unexpected vehicle-data response")
        charge = response.get("charge_state", {}) or {}
        climate = response.get("climate_state", {}) or {}
        vehicle = response.get("vehicle_state", {}) or {}
        if not all(isinstance(group, dict) for group in (charge, climate, vehicle)):
            raise APIError(502, "Unexpected vehicle-data groups")
        fields = {k: charge.get(k) for k in ("battery_level", "charge_limit_soc", "charging_state", "charger_power")}
        fields.update({k: climate.get(k) for k in ("inside_temp", "outside_temp", "driver_temp_setting", "is_climate_on")})
        fields.update(vin=vin, display_name=response.get("display_name", "Tesla"), state=response.get("state", "unknown"), locked=vehicle.get("locked"))
        return fields

    @staticmethod
    def validate_command(command, parameters):
        if not isinstance(command, str) or command not in COMMANDS or not isinstance(parameters, dict):
            raise APIError(400, "Unsupported command")
        expected = {"percent"} if command == "set_charge_limit" else {"driver_temp", "passenger_temp"} if command == "set_temps" else set()
        if set(parameters) != expected:
            raise APIError(400, "Command parameter names do not match")
        for name, value in parameters.items():
            if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
                raise APIError(400, "Command parameters must be finite numbers")
            low, high = (50, 100) if name == "percent" else (15, 28)
            if value < low or value > high or (name == "percent" and int(value) != value):
                raise APIError(400, f"{name} must be between {low} and {high}")
        return dict(parameters)

    def command(self, vin, command, parameters):
        self.validate_vehicle(vin)
        parameters = self.validate_command(command, parameters)
        if not self.command_lock.acquire(blocking=False):
            raise APIError(409, "A vehicle command is already in progress")
        try:
            now = time.monotonic()
            if self.config.live and now - self.last_command < 2:
                raise APIError(429, "Wait two seconds between vehicle commands")
            self.last_command = now
            if not self.config.live:
                return self.demo_command(command, parameters)
            path = f"/api/1/vehicles/{vin}/wake_up" if command == "wake_up" else f"/api/1/vehicles/{vin}/command/{command}"
            result = self.request(path, parameters, command=True).get("response")
            if command == "wake_up":
                return {"result": isinstance(result, dict) and result.get("state") == "online", "reason": "Wake requested; refresh status manually"}
            if not isinstance(result, dict) or not isinstance(result.get("result"), bool):
                raise APIError(502, "Command response did not report an execution result")
            reason = str(result.get("reason", ""))[:300].replace(self.config.token, "[redacted]")
            return {"result": result["result"], "reason": reason}
        finally:
            self.command_lock.release()

    def demo_command(self, command, params):
        if command in {"door_lock", "door_unlock"}:
            self.demo["locked"] = command == "door_lock"
        elif command in {"auto_conditioning_start", "auto_conditioning_stop"}:
            self.demo["is_climate_on"] = command.endswith("start")
        elif command == "set_charge_limit":
            self.demo["charge_limit_soc"] = params["percent"]
        elif command == "set_temps":
            self.demo["driver_temp_setting"] = params["driver_temp"]
        elif command in {"charge_start", "charge_stop"}:
            self.demo["charging_state"] = "Charging" if command == "charge_start" else "Stopped"
            self.demo["charger_power"] = 7 if command == "charge_start" else 0
        return {"result": True, "reason": "Simulated locally; no vehicle was contacted"}


class Handler(SimpleHTTPRequestHandler):
    server_version = "MuseCAN/0.1.0"

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def log_message(self, format, *args):
        # Keep VINs and user-selected paths out of access logs.
        pass

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'")
        super().end_headers()

    def json_response(self, payload, status=200):
        data = json.dumps(payload, ensure_ascii=False, allow_nan=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def check_local(self, write=False):
        host = self.headers.get("Host", "")
        port = self.server.server_address[1]
        if host not in {f"127.0.0.1:{port}", f"localhost:{port}"}:
            raise APIError(403, "Use the loopback address shown at startup")
        origin = self.headers.get("Origin")
        if origin and origin not in {f"http://127.0.0.1:{port}", f"http://localhost:{port}"}:
            raise APIError(403, "Cross-origin access is disabled")
        if self.headers.get("Sec-Fetch-Site") == "cross-site":
            raise APIError(403, "Cross-site access is disabled")
        if write and not secrets.compare_digest(self.headers.get("X-MuseCAN-Session", ""), self.server.session):
            raise APIError(403, "Reload the app to obtain a session")

    def do_GET(self):
        try:
            self.check_local()
            route = urlsplit(self.path).path
            if route == "/api/health":
                self.json_response({"mode": "live" if self.server.client.config.live else "demo", "region": self.server.client.config.region, "session": self.server.session})
            elif route == "/api/vehicles":
                self.json_response({"vehicles": self.server.client.list_vehicles()})
            elif route.startswith("/api/state/"):
                self.json_response({"state": self.server.client.state(route.removeprefix("/api/state/"))})
            elif route.startswith("/api/"):
                raise APIError(404, "Unknown API route")
            else:
                # Serve only public application assets, never repository files or secrets.
                path = unquote(route).lstrip("/") or "index.html"
                allowed = path in {"index.html", "LICENSE"} or (path.startswith(("src/", "assets/", "examples/", "docs/")) and Path(path).suffix in {".html", ".js", ".css", ".svg", ".png", ".md", ".dbc", ".log", ".txt", ".csv", ".jsonl"})
                resolved = (ROOT / path).resolve()
                if not allowed or ROOT not in resolved.parents or "\\" in path or any(part.startswith(".") for part in Path(path).parts) or not resolved.is_file():
                    raise APIError(404, "Not found")
                super().do_GET()
        except APIError as error:
            self.json_response({"error": str(error)}, error.status)

    def do_HEAD(self):
        self.send_error(405)

    def do_POST(self):
        try:
            self.check_local(write=True)
            if self.path != "/api/command":
                raise APIError(404, "Unknown API route")
            if self.headers.get_content_type() != "application/json":
                raise APIError(415, "Use application/json")
            try:
                length = int(self.headers.get("Content-Length", "0"))
                if length < 2 or length > 4096:
                    raise ValueError
                body = json.loads(self.rfile.read(length))
                if not isinstance(body, dict) or set(body) != {"vin", "command", "parameters"}:
                    raise ValueError
            except (ValueError, UnicodeError):
                raise APIError(400, "Invalid command JSON") from None
            result = self.server.client.command(body["vin"], body["command"], body["parameters"])
            self.json_response({"execution": result, "mode": "live" if self.server.client.config.live else "demo"})
        except APIError as error:
            self.json_response({"error": str(error)}, error.status)


def make_server(config=None, port=8765):
    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    server.client = TeslaClient(config or Config())
    server.session = secrets.token_urlsafe(32)
    server.daemon_threads = True
    return server


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--live", action="store_true", help="Connect to Tesla using server-side environment credentials")
    parser.add_argument("--port", type=int, default=8765)
    args = parser.parse_args()
    config = Config(live=args.live, region=os.environ.get("TESLA_REGION", "na"), token=os.environ.get("TESLA_ACCESS_TOKEN", ""), proxy=os.environ.get("TESLA_COMMAND_PROXY", "https://localhost:4443"), ca_file=os.environ.get("TESLA_PROXY_CA") or None)
    try:
        server = make_server(config, args.port)
    except (ValueError, OSError) as error:
        parser.exit(1, str(error) + "\n")
    print(f"MuseCAN {'LIVE' if args.live else 'DEMO'} · http://127.0.0.1:{server.server_address[1]} · Ctrl+C to stop", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
