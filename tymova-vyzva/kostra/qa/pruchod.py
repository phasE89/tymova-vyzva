"""Projde celou hru v prohlížeči na tomhle počítači, s vymyšleným týmem a prázdnou databází. Nic neposílá na internet.

    python3 qa/pruchod.py [složka pro snímky]        (jinak qa/snimky)

Hra běží na volném portu; PORT=3470 vybere jiný. Potřebuje Node 22 a Playwright pro Python: pip install playwright && playwright install chromium
Když něco nesedí, vypíše to a skončí chybou. Co je v nastavení vypnuté, přeskočí.
"""
import os
import re
import signal
import socket
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

from playwright.sync_api import TimeoutError as PlaywrightTimeout, sync_playwright

ROOT = Path(__file__).resolve().parent.parent
BUILT = "--sestavena" in sys.argv  # npm run build first
WAY = "--cesta" in sys.argv  # only the numbered pictures for a judge, no checks
FOLDERS = [a for a in sys.argv[1:] if not a.startswith("--")]
SHOTS = Path(FOLDERS[0] if FOLDERS else ROOT / "qa/snimky").resolve()
PIN, PARENTS, COACH = "2580", "1357", "2468"  # the made-up team of scripts/ukazka.mjs
TABS = ["domu", "kabina", "zebricek", "odznaky", "profil"]
problems: list[str] = []


def check(ok, what):
    print(("  ano  " if ok else "  NE   ") + what, flush=True)
    if not ok:
        problems.append(what)
    return ok


def start():
    """The local game on a free port. Returns the process, its address and the file with its output."""
    with socket.socket() as s:
        s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)  # The same PORT twice in a row.
        s.bind(("127.0.0.1", int(os.environ.get("PORT", 0))))
        port = s.getsockname()[1]
    log = SHOTS / "server.log"
    server = subprocess.Popen(["node", "scripts/local.mjs", "--ukazka", *(["--start"] if BUILT else []), *(["--termin"] if WAY else [])], cwd=ROOT, env={**os.environ, "PORT": str(port), "ADMIN_PIN": COACH},
                              stdout=log.open("w"), stderr=subprocess.STDOUT, start_new_session=True)
    # Half a minute as a rule; a computer busy with other things needs many times that.
    until = time.time() + 900
    while time.time() < until:
        text = log.read_text(errors="replace")
        if "Ukázka z " in text:
            url = f"http://127.0.0.1:{port}"
            # The development server builds a page on its first visit. On a busy computer that outlasts the browser's patience.
            for path in ("/", "/rodice"):
                try:
                    urllib.request.urlopen(url + path, timeout=180).read()
                except urllib.error.HTTPError:
                    pass  # A page switched off in the settings.
            return server, url
        if server.poll() is not None or "nepovedlo" in text:
            break
        time.sleep(.3)
    stop(server)
    text = log.read_text(errors="replace")
    if "Another next dev server" in text:
        sys.exit("Hra z téhle složky už běží v jiném okně. Zastav ji tam (Ctrl+C) a spusť průchod znovu; pouští si vlastní.")
    sys.exit("Místní hra nenaběhla. Její výpis:\n" + text[-2000:])


def stop(server):
    try:
        os.killpg(server.pid, signal.SIGTERM)
        server.wait(10)
    except (ProcessLookupError, subprocess.TimeoutExpired):
        pass


# Everything a finger can press must answer 21 px from its middle in all four directions (44 px targets). The toys on
# the scene are left out: on a narrow phone they may touch each other.
# The shown cell against the drawn one (style.aspectRatio comes from lib/sheets.ts). A drill with a still picture only must
# not grow out of its field.
SQUEEZED = """() => [...document.querySelectorAll('.film, .still')].filter(el => {
  const r = el.getBoundingClientRect(), box = el.parentElement.getBoundingClientRect();
  if (el.matches('.still')) return r.width > box.width + 1 || r.height > box.height + 1;
  const [w, h] = el.style.aspectRatio.split('/').map(Number);
  return !w || Math.abs(r.width / r.height / (w / h) - 1) > .03;
}).map(el => el.closest('[data-art]')?.dataset.art)"""
SMALL = """() => {
  const press = 'button, a[href], input, summary, label';
  const area = document.querySelector('dialog[open]') ?? document.body;
  return [...area.querySelectorAll('button, a[href], input, summary')].filter(el => {
    if (!el.checkVisibility() || el.closest('.skip, .sr-only, .home-scene')) return false;
    el.scrollIntoView({ block: 'center', behavior: 'instant' });
    const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    return ![[21, 0], [-21, 0], [0, 21], [0, -21]].every(([dx, dy]) => {
      const hit = document.elementFromPoint(x + dx, y + dy)?.closest(press);
      return hit === el || hit?.control === el;
    });
  }).map(el => (el.getAttribute('aria-label') || el.textContent || el.id).trim().slice(0, 40));
}"""


def way(url, phone, shot, tab):
    """Numbered pictures of the first visit with the goal as it is set, then the parents and the coach: for somebody who judges the game."""
    names = []

    def picture(page, name, whole=False):
        size = page.viewport_size
        if whole:  # The bar at the bottom of the window would stand in the middle of the picture.
            page.set_viewport_size({**size, "height": max(size["height"], min(8000, page.evaluate("document.documentElement.scrollHeight")))})
        names.append(f"{len(names) + 1:02}-{name}")
        shot(page, names[-1])
        page.set_viewport_size(size)
        print("  " + names[-1])

    context, page = phone(device_scale_factor=2)
    page.goto(url)
    page.locator(".shirt").first.wait_for()
    picture(page, "vyber-hrace")
    newcomer = next(p for p in context.request.get(url + "/api/roster").json()["players"] if not p["has_pin"])
    page.locator(f"[data-player='{newcomer['id']}']").click()
    picture(page, "pin")
    for digit in PIN + PIN:
        page.locator(".keypad").get_by_role("button", name=digit, exact=True).click()
    page.locator(".training").wait_for()
    picture(page, "domu")
    picture(page, "domu-cela-stranka", whole=True)
    for plus in page.locator(".drill .more").all():
        plus.click(delay=1500)  # held: a number a child would really write
    picture(page, "vyplneny-trenink")
    page.locator(".save").click()
    page.locator(".receipt").wait_for()
    won = page.locator(".new-badges .main-button")
    try:
        won.wait_for(timeout=4000)
        picture(page, "novy-odznak")
        won.click()
        page.locator(".new-badges").wait_for(state="detached")
    except PlaywrightTimeout:
        pass
    picture(page, "ulozeno")
    for name in TABS[1:]:
        tab(page, name)
        picture(page, name)

    if context.request.get(url + "/rodice").ok:
        _, parent = phone(device_scale_factor=2)
        parent.goto(url + "/rodice")
        parent.locator("input[name=pin]").fill(PARENTS)
        picture(parent, "rodice-vstup")
        parent.locator("form .main-button").click()
        parent.locator(".guest-line").wait_for()
        picture(parent, "rodice-domu")

    office, coach = phone(device_scale_factor=2)
    office.request.post(url + "/api/admin/login", data={"pin": COACH}, headers={"origin": url})
    coach.goto(url + "/admin")
    coach.locator(".coach-tabs a").first.wait_for()
    for link in coach.locator(".coach-tabs a").all():
        link.click()
        coach.wait_for_timeout(400)
        picture(coach, "sprava-" + link.get_attribute("href").strip("#"), whole=True)


def main(url, browser):
    def phone(width=390, height=844, **more):
        context = browser.new_context(viewport={"width": width, "height": height}, locale="cs-CZ", has_touch=width < 900, is_mobile=width < 900, **more)
        page = context.new_page()
        page.set_default_timeout(20000)
        page.set_default_navigation_timeout(120000)  # A computer busy with other things, as at the start of the server.
        page.on("console", lambda m: m.type == "error" and "401" not in m.text and "ERR_INTERNET_DISCONNECTED" not in m.text and problems.append(f"konzole ({width}): {m.text[:200]}"))
        page.on("pageerror", lambda e: problems.append(f"chyba stránky ({width}): {e}"))
        return context, page

    def shot(page, name):
        # A picture of a window half way in cannot be judged. The mascot never stops, so the wait has an end.
        page.evaluate("""() => Promise.race([new Promise(r => setTimeout(r, 1200)), Promise.allSettled(document.getAnimations()
            .filter(a => a.effect.getComputedTiming().iterations !== Infinity).map(a => a.finished))])""")
        page.mouse.move(0, 0)  # A mouse left over a button would show its other look.
        page.screenshot(path=SHOTS / f"{name}.png")

    def tab(page, name):
        page.locator(f".tabs a[href='#{name}']").click()
        page.locator(f"main.page-{name}").wait_for()

    def state(context, guest=False):
        return context.request.get(url + ("/api/guest/state" if guest else "/api/state")).json()

    def new_badges(page, before, after, why):
        """A badge won by the last step has to show by itself; then it is put away."""
        won = {b["code"] for b in after["badges"]} - {b["code"] for b in before["badges"]}
        if won:
            page.locator(".new-badges").wait_for()
            check(page.locator(".new-badges li").count() == len(won), f"{why}: nový odznak se ukázal")
            shot(page, "novy-odznak")
            page.locator(".new-badges .main-button").click()
            page.locator(".new-badges").wait_for(state="detached")
        return won

    if WAY:
        return way(url, phone, shot, tab)
    context, page = phone()
    print("Přihlášení")
    page.goto(url)
    page.locator(".shirt").first.wait_for()
    roster = context.request.get(url + "/api/roster").json()["players"]
    check(page.locator(".shirt").count() == len(roster), "na výběr jsou všechny dresy")
    shot(page, "prihlaseni")
    newcomer = next(p for p in roster if not p["has_pin"])
    page.locator(f"[data-player='{newcomer['id']}']").click()
    for digit in PIN + PIN[:3]:
        page.locator(".keypad").get_by_role("button", name=digit, exact=True).click()
    shot(page, "pin")
    page.locator(".keypad").get_by_role("button", name=PIN[3], exact=True).click()
    page.locator(".training").wait_for()
    check(page.locator(".head-name strong").inner_text() == newcomer["name"], "první PIN zadaný dvakrát pustí hráče dovnitř")

    print("Trénink")
    before = state(context)
    drills = [el.get_attribute("id").removeprefix("plus-") for el in page.locator(".drill .more").all()]
    check(page.locator(".save").is_disabled(), "prázdný trénink uložit nejde")
    for key in drills:
        for _ in range(3):
            page.locator(f"#plus-{key}").click()
    amounts = [el.inner_text() or el.input_value() for el in page.locator(".amount").all()] if page.locator("button.amount").count() else \
        [el.input_value() for el in page.locator(".amount").all()]
    shot(page, "trenink")
    page.reload()
    page.locator(".save:enabled").wait_for()
    again = page.locator(".amount").evaluate_all("all => all.map(el => el.value || el.textContent)")
    check(again == amounts and all(a not in ("", "0", "0:00") for a in again), "rozepsaná čísla přežijí obnovení stránky")
    promised = int(re.sub(r"\D", "", page.locator(".save span").inner_text()) or 0)
    page.locator(".save").click()
    page.locator(".receipt").wait_for()
    after = state(context)
    check(len(after["logs"]) == len(before["logs"]) + 1, "trénink je v databázi")
    check(after["logs"][0]["awarded_points"] == promised, f"tlačítko slibovalo tolik bodů, kolik server dal ({promised})")
    check(after["team_points"] == before["team_points"] + promised, "body se přičetly týmu")
    new_badges(page, before, after, "trénink")
    shot(page, "zapsano")

    print("Bez signálu")
    first, step = drills[0], after["logs"][0]["amounts"][drills[0]] // 3
    before = after
    page.locator(f"#plus-{first}").click(delay=1800)  # held, not tapped
    context.set_offline(True)
    page.locator(".save").click()
    page.locator(".training .error").wait_for()
    shot(page, "bez-signalu")
    # The child closes the game and opens it again at home.
    page.evaluate("sessionStorage.clear()")
    page.goto("about:blank")
    context.set_offline(False)
    page.goto(url)
    page.locator(".receipt").wait_for()
    after = state(context)
    check(len(after["logs"]) == len(before["logs"]) + 1, "trénink uložený bez signálu se po otevření hry poslal sám, a jen jednou")
    check(after["logs"][0]["amounts"][first] > step, "držené plus počítá dál")
    new_badges(page, before, after, "druhý trénink")

    print("Kabina")
    tab(page, "kabina")
    mine = page.locator(".post:not(.team-post)").first  # the training may have brought the team a reward, which is above it
    check(mine.locator(".name-button").inner_text() == newcomer["name"], "nahoře je můj trénink")
    check(mine.locator(".react-button").count() == 0, "na svůj příspěvek reagovat nejde")
    foreign = page.locator(".post", has=page.locator(".react-button")).first
    foreign.locator(".react-button").click()
    before = state(context)
    foreign.locator(".palette button").first.click()
    foreign.locator(".reaction-pill .mine").wait_for()
    page.wait_for_function("id => fetch('/api/state').then(r => r.json()).then(s => s.events.some(e => e.reactions.some(r => r.players.some(p => p.id === id))))", arg=newcomer["id"])
    check(True, "reakce je uložená")
    new_badges(page, before, state(context), "reakce")
    shot(page, "kabina")
    older = page.locator(".more-button")
    if older.count():
        count = page.locator(".post").count()
        older.click()
        page.wait_for_function("n => document.querySelectorAll('.post').length > n", arg=count)
        check(True, "starší příspěvky se načtou")

    print("Žebříček")
    tab(page, "zebricek")
    for button in page.locator(".measure button").all():
        button.click()
        check(1 <= page.locator(".table").first.locator("li").count() <= 10, "podle čeho: " + button.inner_text())
    page.locator(".measure button").first.click()
    page.locator(".everyone summary").click()
    everyone = len(state(context)["rankings"])
    check(page.locator(".everyone li button:visible").count() == everyone, f"dole jde najít každého z týmu ({everyone})")
    shot(page, "zebricek-vsichni")
    page.locator(".everyone summary").click()
    page.locator(".table li:not(.me) button").first.click()
    page.locator(".player-card").wait_for()
    shot(page, "karta-spoluhrace")
    if page.locator(".pass").count():
        before = state(context)
        page.locator(".pass button").click()
        page.locator(".pass .sent").wait_for()
        check(len(state(context)["passes"]["sent_today"]) == 1, "přihrávka odešla")
        new_badges(page, before, state(context), "přihrávka")
    page.locator(".player-card .dialog-close").click()
    page.locator(".player-card").wait_for(state="detached")

    print("Odznaky")
    tab(page, "odznaky")
    for button in page.locator(".album .choice button").all():
        button.click()
        check(page.locator(".slot").count() > 0, "stránka alba: " + button.inner_text())
    if page.locator(".slot.secret").count():
        page.locator(".slot.secret").first.click()
        title = page.locator(".badge-card").inner_text()
        check("???" in title or "Tajný" in title, "tajný odznak neprozrazuje jméno")
        page.locator(".dialog-close").click()
    page.locator(".album .choice button").first.click()
    page.locator(".slot").first.click()
    page.locator(".flip").click()
    page.wait_for_timeout(600)
    shot(page, "odznak")
    page.locator(".dialog-close").click()

    print("Profil")
    tab(page, "profil")
    before = state(context)
    page.locator(".ticket-face").click()
    page.locator(".avatars li button").first.click()
    page.locator(".avatars").wait_for(state="detached")
    page.wait_for_function("() => document.querySelector('.ticket-face img')")
    new_badges(page, before, state(context), "obrázek")
    page.locator(".history-delete").first.click()
    page.locator(".history-ask button").first.click()
    page.locator(".history-ask").wait_for(state="detached")
    check(len(state(context)["logs"]) == len(before["logs"]) - 1, "čerstvý zápis jde smazat")
    shot(page, "profil")

    print("Splněný cíl a oslava")
    coach = browser.new_context().request
    coach.post(url + "/api/admin/login", data={"pin": COACH})
    total, settings = state(context)["team_points"], state(context)["settings"]
    rewards = settings["milestones"]
    goal = [{**m, "points": max(1, total * (i + 1) // (len(rewards) + 1))} for i, m in enumerate(rewards)]
    saved = coach.post(url + "/api/admin/settings", data={"goal_auto": False, "goal_points": goal[-1]["points"], "milestones": goal})
    check(saved.ok, "trenér může změnit cíl")
    tab(page, "domu")
    page.reload()
    page.locator("button.cup").click()
    page.locator(".party").wait_for()
    page.wait_for_function("() => fetch('/api/state').then(r => r.json()).then(s => s.deeds.party)")
    check(True, "pohár otevře oslavu a trenér o tom ví")
    page.wait_for_timeout(500)
    shot(page, "oslava")
    if page.locator(".prize").count():
        page.locator(".prize").click()
        page.locator(".prize.turned").wait_for()
    page.locator(".party .main-button").click()

    print("Šířky a velikost tlačítek")
    signed = context.storage_state()
    for width, height in [(320, 640), (390, 844), (1280, 800)]:
        sized, view = phone(width, height, storage_state=signed)
        view.goto(url)
        for name in TABS:
            tab(view, name)
            view.wait_for_timeout(200)
            view.mouse.move(0, 0)
            view.screenshot(path=SHOTS / f"{name}-{width}.png", full_page=True)
            wider = view.evaluate("document.documentElement.scrollWidth - innerWidth")
            small = view.evaluate(SMALL) if width < 900 else []
            if name == "domu":
                squeezed = view.evaluate(SQUEEZED)
                check(not squeezed, f"figurky na {width} mají správný poměr stran" + (f": {squeezed}" if squeezed else ""))
            if name == "domu" and width == 390:
                view.set_viewport_size({"width": 390, "height": 664})  # An iPhone with Safari's own bars.
                view.evaluate("scrollTo({ top: 0, behavior: 'instant' })")
                save, bar = (view.locator(what).bounding_box() for what in (".save", ".tabs"))
                check(save["y"] + save["height"] / 2 < bar["y"], "Uložit je vidět bez posunutí i na telefonu s lištami prohlížeče")
                view.set_viewport_size({"width": width, "height": height})
            check(wider <= 0 and not small, f"{name} na {width}" + (f": o {wider} širší" if wider > 0 else "") + (f": malá tlačítka {small[:4]}" if small else ""))
        sized.close()
    tab(page, "profil")
    page.locator(".profile-end .more-button").click()
    page.locator(".shirt").first.wait_for()
    check(context.request.get(url + "/api/state").status == 401, "odhlášení funguje")

    print("Host")
    visit, page = phone()
    if visit.request.get(url + "/rodice").status == 404:
        return print("  vypnuto v nastavení")
    page.goto(url + "/rodice")
    page.locator("input[name=pin]").fill(PARENTS)
    page.locator("form .main-button").click()
    page.locator(".guest-line").wait_for()
    points = state(visit, guest=True)["team_points"]
    page.locator(f"#plus-{drills[0]}").click()
    page.locator(".save").click()
    page.locator(".training .error").wait_for()
    check(state(visit, guest=True)["team_points"] == points, "host vidí hru a nic neuloží")
    shot(page, "host")
    for name in TABS:
        tab(page, name)
    tab(page, "zebricek")
    children = page.locator(".everyone li button:visible")
    check(children.count() == len(state(visit, guest=True)["rankings"]), "rodič najde každé dítě")
    children.last.click()
    page.locator(".player-card").wait_for()
    shot(page, "host-karta")


if __name__ == "__main__":
    SHOTS.mkdir(parents=True, exist_ok=True)
    signal.signal(signal.SIGTERM, lambda *_: sys.exit("Průchod někdo ukončil."))  # so the server below is stopped too
    began = time.time()
    server, address = start()
    print(f"Hra běží ({time.time() - began:.0f} s)")
    try:
        with sync_playwright() as playwright:
            chromium = playwright.chromium.launch()
            try:
                main(address, chromium)
            except Exception as error:  # a step that never came true: say which one and show the rest of the report
                problems.append(f"průchod se zastavil: {str(error)[:600]}")
            chromium.close()
    finally:
        stop(server)
    print(f"\nSnímky: {SHOTS}\nTrvalo to {time.time() - began:.0f} s.")
    if problems:
        sys.exit("Nesedí:\n- " + "\n- ".join(dict.fromkeys(problems)))
    print("Všechno sedí.")
