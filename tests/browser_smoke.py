"""Real-browser smoke checks using a local server and in-browser Firebase stubs.
Never sends traffic to the live Firebase project.
"""
import csv
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
PAYLOAD = '<img src=x onerror="window.__reportHtmlExecuted=1">'
FORMULA = '  =1+1,"quoted"'
AUTH = """
export const browserSessionPersistence = {};
export const getAuth = () => ({});
export const setPersistence = async () => {};
export const signInAnonymously = async () => ({user:{uid:"smoke-user"}});
"""
DB = """
export const getDatabase=()=>({});
export const ref=(db,path)=>({path});
export const onValue=(r,cb)=>{if(r.path==='.info/connected')cb({val:()=>true});else if(r.path==='.info/serverTimeOffset')cb({val:()=>0});return ()=>{}};
export const get=async()=>{throw Error('Smoke tests must not read real rooms')};
export const set=async()=>{throw Error('Smoke tests must not write real rooms')};
export const update=set, runTransaction=set;
export const serverTimestamp=()=>0;
export const query=(...args)=>args,orderByChild=x=>x,limitToLast=x=>x;
"""


def route_local_only(route):
    url = route.request.url
    if url.startswith("http://127.0.0.1:"):
        return route.continue_()
    if "gstatic.com/firebasejs/" in url:
        body = {
            "firebase-app.js": "export const initializeApp=()=>({});",
            "firebase-auth.js": AUTH,
            "firebase-database.js": DB,
        }.get(url.rsplit("/", 1)[-1])
        if body:
            return route.fulfill(status=200, body=body, content_type="application/javascript", headers={"Access-Control-Allow-Origin": "*"})
    # Deterministic tests do not rely on external fonts, image rendering or Tailwind CDN.
    return route.abort()


def main():
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=str(ROOT)))
    worker = Thread(target=server.serve_forever, daemon=True)
    worker.start()
    base = f"http://127.0.0.1:{server.server_port}/"
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(headless=True, args=["--no-sandbox"])
            context = browser.new_context(accept_downloads=True, viewport={"width": 1200, "height": 900})
            context.route("**/*", route_local_only)
            context.add_init_script(script=f"""
                if (!localStorage.getItem('pokerPlanningReports')) {{
                    localStorage.setItem('pokerPlanningReports', JSON.stringify([
                        {{id:1,timestamp:'2026-12-25',groupName:{PAYLOAD!r},totalPoints:8,velocity:2,votes:{{'موز':8}}}},
                        {{id:2,timestamp:'2026-12-25',groupName:{FORMULA!r},totalPoints:5,velocity:1,votes:{{'سیب':5}}}}
                    ]));
                }}
            """)
            page = context.new_page()
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.goto(base + "index.html", wait_until="load")
            expect(page.locator('a[href="online-v2.html"]')).to_be_visible()
            expect(page.locator('a[href="#groupName"]')).to_be_visible()
            locale = page.locator('.poker-languages:not(.poker-fullscreen-control)')
            locale.locator('button[lang="en"]').click()
            expect(page.locator("html")).to_have_attribute("dir", "ltr")
            expect(page.locator('a[href="online-v2.html"]')).to_have_text("Open online edition")
            expect(page.locator("#groupName")).to_have_attribute("placeholder", "Team name")
            assert page.evaluate("localStorage.getItem('pmpiranPokerLanguage')") == "en"
            locale.locator('button[lang="fa"]').click()
            expect(page.locator("html")).to_have_attribute("dir", "rtl")
            page.locator("#tab-reports").click()
            expect(page.locator("#reportsTableBody")).to_contain_text(PAYLOAD)
            assert page.locator("#reportsTableBody img").count() == 0
            assert page.evaluate("window.__reportHtmlExecuted") is None
            messages = []
            page.on("dialog", lambda d: (messages.append(d.message), d.accept()))
            page.locator('.view-details-btn[data-id="1"]').click()
            assert messages and "جزئیات گزارش" in messages[0] and "<h3" not in messages[0]
            with page.expect_download() as download:
                page.locator("#downloadReports").click()
            with open(download.value.path(), encoding="utf-8-sig", newline="") as f:
                rows = list(csv.reader(f))
            assert len(rows) == 3, rows
            assert rows[1][1] == PAYLOAD and rows[2][1] == "'" + FORMULA, rows
            locale.locator('button[lang="en"]').click()
            expect(page.locator('.view-details-btn[data-id="1"]')).to_have_text("View details")
            page.locator('.view-details-btn[data-id="1"]').click()
            assert "Report details" in messages[-1]
            with page.expect_download() as download:
                page.locator("#downloadReports").click()
            with open(download.value.path(), encoding="utf-8-sig", newline="") as f:
                english_rows = list(csv.reader(f))
            assert english_rows[0][1] == "Team name" and english_rows[1][1] == PAYLOAD
            print("PASS local report: FA/EN headers/details, literal text display, CSV formula and quote regression")

            # Exercise the actual V1 user journey.
            page.locator("#tab-enter").click()
            page.locator("#groupName").fill("Test team")
            page.locator("#startButton").click()
            expect(page.locator("#tab-content-scenario")).to_be_visible()
            for index in range(10):
                page.locator(".fruit-option").nth(index).click()
            expect(page.locator("#nextToInfo")).to_be_enabled()
            page.locator("#nextToInfo").click()
            page.locator("#nextToVote").click()
            expect(page.locator(".story-points-select")).to_have_count(10)
            for select in page.locator(".story-points-select").all():
                select.select_option("2")
            locale.locator('button[lang="fa"]').click()
            assert page.locator('.story-points-select[data-fruit="موز"]').input_value() == "2"
            locale.locator('button[lang="en"]').click()
            assert page.locator('.story-points-select[data-fruit="موز"]').input_value() == "2"
            expect(page.locator("#submitVotes")).to_be_enabled()
            page.locator("#submitVotes").click()
            expect(page.locator("#totalPoints")).to_contain_text("20")
            page.locator("#velocityInput").fill("3")
            page.locator("#saveToStorageButton").click()
            saved = page.evaluate("JSON.parse(localStorage.getItem('pokerPlanningReports')).at(-1)")
            assert saved["groupName"] == "Test team" and saved["totalPoints"] == 20 and saved["velocity"] == 3, saved
            assert saved["votes"]["موز"] == 2
            print("PASS local exercise: bilingual switching preserves vote, start, choose ten fruits, result 20, save canonical report")
            # Remove a selected fruit, replace it, and verify the new grid is used.
            page.locator("#tab-scenario").click()
            page.locator(".fruit-option").nth(0).click()
            page.locator(".fruit-option").nth(10).click()
            page.locator("#nextToInfo").click()
            page.locator("#nextToVote").click()
            expect(page.locator(".story-points-select")).to_have_count(10)
            assert page.locator('.story-points-select[data-fruit="موز"]').count() == 0
            assert page.locator('.story-points-select[data-fruit="هندوانه"]').count() == 1
            print("PASS changing selected fruit invalidates stale vote grid")
            assert not errors, errors
            context.close()

            # Multiplayer controls are exercised with local mock Firebase modules, not live data.
            mobile = browser.new_context(viewport={"width": 390, "height": 844})
            mobile.route("**/*", route_local_only)
            online = mobile.new_page()
            online_errors = []
            online.on("pageerror", lambda error: online_errors.append(str(error)))
            online.goto(base + "online-v2.html", wait_until="load")
            expect(online.locator("#connection")).to_contain_text("اتصال برقرار است")
            expect(online.locator("#entry a[href='index.html']")).to_be_visible()
            online_locale = online.locator('main > header .poker-languages')
            online_locale.locator('button[lang="en"]').click()
            expect(online.locator("html")).to_have_attribute("dir","ltr")
            expect(online.locator("#connection")).to_contain_text("Connected")
            expect(online.locator("#chooseCreate")).to_have_text("Create a new game")
            online.locator("#chooseCreate").click()
            expect(online.locator("#groupField")).to_be_visible()
            expect(online.locator("#enter")).to_be_enabled()
            assert online.locator('input[name="gameMode"]').count() == 4
            online.locator("#name").fill("نام تست")
            online_locale.locator('button[lang="fa"]').click()
            assert online.locator("#name").input_value() == "نام تست"
            expect(online.locator("#entryTitle")).to_have_text("شما میزبان بازی هستید")
            online_locale.locator('button[lang="en"]').click()
            expect(online.locator("#entryTitle")).to_have_text("You are the host")
            online.locator('#backMode').click()
            online.locator("#chooseJoin").click()
            expect(online.locator("#codeField")).to_be_visible()
            assert online.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
            assert not online_errors, online_errors
            expect(online.locator("#entryTitle")).to_have_text("Join the team game")
            online.goto(base + "online-v2.html?room=ABCDEF123456&lang=en", wait_until="load")
            expect(online.locator("#code")).to_have_value("ABCDEF123456")
            expect(online.locator("#connection")).to_contain_text("Connected")
            online_locale.locator('button[lang="fa"]').click()
            assert "room=ABCDEF123456" in online.url and "lang=fa" in online.url
            expect(online.locator("html")).to_have_attribute("dir", "rtl")
            assert online.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
            print("PASS online mock/mobile: FA/EN connection, form and user inputs preserved, invite URL and layout at 390 px")
            mobile.close()
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
    print("Browser smoke passed. No live Firebase access; multiplayer and PNG export still need staging acceptance.")


if __name__ == "__main__":
    main()
