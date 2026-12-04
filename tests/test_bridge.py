"""Loopback HTTP integration and mocked-live transport tests; never contacts Tesla."""
from importlib.util import spec_from_file_location, module_from_spec
import json
from pathlib import Path
import sys
import threading
import unittest
from urllib.error import HTTPError
from urllib.request import Request, urlopen

spec = spec_from_file_location("muse_bridge", Path(__file__).resolve().parents[1] / "bridge/server.py")
bridge = module_from_spec(spec)
sys.modules[spec.name] = bridge
spec.loader.exec_module(bridge)


class BridgeHTTPTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = bridge.make_server(port=0)
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()
        cls.base = f"http://127.0.0.1:{cls.server.server_port}"

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        cls.thread.join(timeout=2)

    def request(self, path, body=None, **headers):
        data = json.dumps(body).encode() if body is not None else None
        if data is not None:
            headers.setdefault("Content-Type", "application/json")
        req = Request(self.base + path, data=data, headers=headers)
        try:
            with urlopen(req, timeout=3) as response:
                return response.status, json.load(response)
        except HTTPError as error:
            return error.code, json.load(error)

    def post(self, command, parameters=None, **headers):
        return self.request("/api/command", {"vin": bridge.DEMO_VIN, "command": command, "parameters": parameters or {}}, **{"X-MuseCAN-Session": self.server.session, **headers})

    def test_health_and_vehicle(self):
        status, health = self.request("/api/health")
        self.assertEqual(status, 200)
        self.assertEqual(health["mode"], "demo")
        self.assertNotIn("token", health)
        self.assertEqual(self.request("/api/vehicles")[1]["vehicles"][0]["vin"], bridge.DEMO_VIN)

    def test_unlock_and_charge_limit_change_demo_state(self):
        self.assertTrue(self.post("door_unlock")[1]["execution"]["result"])
        self.assertFalse(self.request("/api/state/" + bridge.DEMO_VIN)[1]["state"]["locked"])
        self.assertEqual(self.post("set_charge_limit", {"percent": 90})[0], 200)
        self.assertEqual(self.request("/api/state/" + bridge.DEMO_VIN)[1]["state"]["charge_limit_soc"], 90)

    def test_missing_session_is_rejected(self):
        status, _ = self.request("/api/command", {"vin": bridge.DEMO_VIN, "command": "door_lock", "parameters": {}})
        self.assertEqual(status, 403)

    def test_cross_origin_and_host_are_rejected(self):
        self.assertEqual(self.request("/api/health", Origin="https://unrelated.example")[0], 403)
        self.assertEqual(self.request("/api/health", Host="unrelated.example")[0], 403)
        self.assertEqual(self.post("door_lock", Origin="null")[0], 403)

    def test_commands_and_parameters_are_allowlisted(self):
        for command, params in [(None, {}), ([], {}), ("remote_start_drive", {}), ("set_charge_limit", {"percent": 101}), ("set_temps", {"driver_temp": 0}), ("door_lock", {"ignored": True})]:
            with self.subTest(command=command):
                self.assertEqual(self.post(command, params)[0], 400)

    def test_unauthorized_vehicle_and_unknown_route(self):
        self.assertEqual(self.request("/api/state/NOT-MY-CAR")[0], 400)
        self.assertEqual(self.request("/api/anything")[0], 404)

    def test_private_paths_are_not_served(self):
        for path in ["/.git/config", "/bridge/server.py", "/package.json", "/src/../.git/config"]:
            with self.subTest(path=path):
                self.assertEqual(self.request(path)[0], 404)

    def test_static_app_and_security_headers(self):
        with urlopen(self.base + "/", timeout=3) as response:
            self.assertIn(b"MuseCAN", response.read())
            self.assertEqual(response.headers["Cache-Control"], "no-store")
            self.assertIn("frame-ancestors 'none'", response.headers["Content-Security-Policy"])


class LiveContractTests(unittest.TestCase):
    def client(self):
        client = bridge.TeslaClient(bridge.Config(live=True, token="test-credential-never-used-on-network"))
        client.vehicles = {"5YJ3E1EA0KF000000"}
        return client

    def test_live_requires_token_and_https_loopback_proxy(self):
        for config in [bridge.Config(live=True), bridge.Config(live=True, token="test", proxy="http://localhost:4443"), bridge.Config(live=True, token="test", proxy="https://other.example")]:
            with self.assertRaises(ValueError):
                config.validate()

    def test_live_route_and_false_result_are_preserved(self):
        client = self.client()
        calls = []
        def request(path, payload, **kwargs):
            calls.append((path, payload, kwargs))
            return {"response": {"result": False, "reason": "not_charging"}}
        client.request = request
        result = client.command("5YJ3E1EA0KF000000", "charge_start", {})
        self.assertFalse(result["result"])
        self.assertEqual(calls, [("/api/1/vehicles/5YJ3E1EA0KF000000/command/charge_start", {}, {"command": True})])

    def test_wake_route_does_not_use_command_suffix(self):
        client = self.client()
        paths = []
        client.request = lambda path, payload, **kwargs: (paths.append(path) or {"response": {"state": "online"}})
        self.assertTrue(client.command("5YJ3E1EA0KF000000", "wake_up", {})["result"])
        self.assertEqual(paths, ["/api/1/vehicles/5YJ3E1EA0KF000000/wake_up"])

    def test_missing_result_is_not_success(self):
        client = self.client()
        client.request = lambda *args, **kwargs: {"response": {}}
        with self.assertRaises(bridge.APIError):
            client.command("5YJ3E1EA0KF000000", "door_lock", {})

    def test_unlisted_vehicle_never_reaches_transport(self):
        client = self.client()
        client.request = lambda *args, **kwargs: self.fail("Should not reach transport")
        with self.assertRaises(bridge.APIError):
            client.command("5YJ3E1EA0KF999999", "door_lock", {})

    def test_malformed_vehicle_data_is_reported(self):
        client = self.client()
        client.request = lambda *args, **kwargs: {"response": {"charge_state": [1]}}
        with self.assertRaises(bridge.APIError):
            client.state("5YJ3E1EA0KF000000")

    def test_non_finite_parameters_are_rejected(self):
        for value in [float("nan"), float("inf"), True, "80"]:
            with self.assertRaises(bridge.APIError):
                bridge.TeslaClient.validate_command("set_charge_limit", {"percent": value})


if __name__ == "__main__":
    unittest.main()
