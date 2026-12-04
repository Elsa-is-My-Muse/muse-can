"""Optional browser verification: pip install playwright; playwright install chromium.

Runs only offline fixtures, the loopback simulator and mocked live responses.
Usage: python tools/smoke_ui.py [--browser /path/to/chrome] [--screenshots directory]
"""
import argparse
from importlib.util import spec_from_file_location, module_from_spec
import json
from pathlib import Path
import sys
import threading

from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--browser")
    parser.add_argument("--screenshots", type=Path)
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    spec = spec_from_file_location("muse_smoke_bridge", ROOT / "bridge/server.py")
    bridge = module_from_spec(spec)
    sys.modules[spec.name] = bridge
    spec.loader.exec_module(bridge)
    server = bridge.make_server(port=0)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    base = f"http://127.0.0.1:{server.server_port}"
    errors = []
    try:
        with sync_playwright() as p:
            launch = {"headless": True}
            if args.browser:
                launch["executable_path"] = args.browser
            browser = p.chromium.launch(**launch)
            context = browser.new_context(viewport={"width": 1440, "height": 1100}, locale="en-US", offline=True)
            page = context.new_page()
            page.on("pageerror", lambda e: errors.append(str(e)))
            requests = []
            page.on("request", lambda r: requests.append(r.url))
            page.goto((ROOT / "index.html").as_uri())
            expect(page.locator("h1:visible")).to_have_text("Your Tesla, understood.")
            if args.screenshots:
                page.screenshot(path=str(args.screenshots / "tesla-console.png"), full_page=True)
            page.get_by_role("button", name="Unlock", exact=True).click()
            expect(page.locator("#lock-state")).to_have_text("Unlocked")
            page.get_by_role("button", name="Start charging", exact=True).click()
            expect(page.locator("#charge-state")).to_have_text("Charging")
            page.locator("#charge-limit").fill("90")
            page.locator('[data-command="set_charge_limit"]').click()
            expect(page.locator("#hero-limit")).to_have_text("90%")
            page.locator("#language").click()
            expect(page.locator("h1:visible")).to_have_text("你的 Tesla，由你掌握。")
            assert page.locator("#tesla-doc").get_attribute("href") == "docs/tesla.zh-CN.html"
            page.locator("#language").click()
            page.locator('[data-view="explorer"]').click()
            page.locator("#sample").click()
            expect(page.locator("#stat-frames")).to_have_text("246")
            expect(page.locator("#stat-decoded")).to_have_text("240")
            expect(page.locator("#stat-signals")).to_have_text("5")
            assert page.locator("#chart polyline").count() == 1
            with page.expect_download() as pending:
                page.locator("#export").click()
            download = pending.value
            assert download.suggested_filename == "musecan-signals.csv"
            with page.expect_download() as pending_report:
                page.locator("#report").click()
            report = json.loads(Path(pending_report.value.path()).read_text(encoding="utf-8"))
            assert report["sources"]["dictionary"]["name"] == "synthetic.dbc"
            assert len(report["sources"]["recording"]["sha256"]) == 64
            assert report["counts"]["frames"] == 246
            assert report["clockOrigin"] == "elapsed"
            if args.screenshots:
                expect(page.locator("#toast")).to_be_hidden(timeout=8000)
                page.screenshot(path=str(args.screenshots / "can-explorer.png"))
            page.locator("#frame-search").fill("6FF")
            expect(page.locator("#frame-body tr")).to_have_count(6)
            page.locator("#log-file").set_input_files({"name": "negative.log", "mimeType": "text/plain", "buffer": b"(0.0) can0 5A1#F1FF6603\n"})
            expect(page.locator("#stat-frames")).to_have_text("1")
            expect(page.locator("#chart")).to_contain_text("-1.5")
            page.set_viewport_size({"width": 390, "height": 844})
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            page.locator('[data-view="tesla"]').click()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            if args.screenshots:
                page.screenshot(path=str(args.screenshots / "mobile.png"), full_page=True)
            assert all(not r.startswith(("http://", "https://")) for r in requests), requests
            print("PASS: file:// offline, demo controls, Chinese/English, sample, import, graph, CSV export, mobile width; no HTTP requests")
            context.close()

            context = browser.new_context(viewport={"width": 1280, "height": 900}, locale="en-US")
            page = context.new_page()
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.goto(base)
            page.locator("#connect").click()
            expect(page.locator("#mode-text")).to_contain_text("Connected to the local simulator")
            page.get_by_role("button", name="Unlock", exact=True).click()
            expect(page.locator("#lock-state")).to_have_text("Unlocked")
            page.locator("#charge-limit").fill("85")
            page.locator('[data-command="set_charge_limit"]').click()
            expect(page.locator("#hero-limit")).to_have_text("85%")
            print("PASS: local bridge connection, vehicle list, real HTTP demo commands and state refresh")
            context.close()

            context = browser.new_context(locale="en-US")
            page = context.new_page()
            page.on("pageerror", lambda e: errors.append(str(e)))
            fake_vin = "5YJ3E1EA0KF000000"
            fake_state = dict(bridge.TeslaClient(bridge.Config()).demo, vin=fake_vin)
            sent = []
            def mock_api(route):
                endpoint = route.request.url.split("/api/", 1)[1]
                if endpoint == "health":
                    result = {"mode": "live", "session": "mock-session"}
                elif endpoint == "vehicles":
                    result = {"vehicles": [{"vin": fake_vin, "display_name": "Test-only mock", "state": "online"}]}
                elif endpoint.startswith("state/"):
                    result = {"state": fake_state}
                else:
                    sent.append(route.request.post_data_json)
                    result = {"execution": {"result": False, "reason": "test_vehicle_refused"}, "mode": "live"}
                route.fulfill(status=200, content_type="application/json", body=json.dumps(result))
            page.route("**/api/**", mock_api)
            page.goto(base)
            page.locator("#connect").click()
            expect(page.locator("#mode-pill")).to_have_text("LIVE")
            page.get_by_role("button", name="Unlock", exact=True).click()
            expect(page.locator("#command-dialog")).to_be_visible()
            page.get_by_role("button", name="Cancel", exact=True).click()
            assert not sent
            page.get_by_role("button", name="Unlock", exact=True).click()
            page.get_by_role("button", name="Send to vehicle", exact=True).click()
            expect(page.locator("#activity-log .tag").first).to_have_text("Rejected")
            assert sent[0]["command"] == "door_unlock"
            page.get_by_role("button", name="Unlock", exact=True).click()
            page.keyboard.press("Escape")
            expect(page.locator("#command-dialog")).not_to_be_visible()
            assert len(sent) == 1
            print("PASS: mocked live mode labels, explicit action, cancel/Escape, and refused command result")
            assert not errors, errors
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
        thread.join(timeout=2)


if __name__ == "__main__":
    main()
