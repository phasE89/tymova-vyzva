"""Screens and film strips of the running game (npm run ukazka).

    python3 qa/pas.py domu.png                                          one screen of the phone
    python3 qa/pas.py klik.png --krok "klepni:.drill .more" --snimku 12 --po 60 --vyrez ".drill"
    python3 qa/pas.py zebricek.png --krok "klepni:text=Žebříček" --sirka 1280 --vyska 800

For a strip the page's own clock is moved by hand, so every picture has its exact time however slow the computer is:
recording in real time drops frames and shows faults the game does not have. Needs: pip install playwright pillow,
playwright install chromium."""
import argparse, io, sys, urllib.error, urllib.request
from pathlib import Path
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

CLOCK = """(() => {
  const raf = requestAnimationFrame.bind(window), caf = cancelAnimationFrame.bind(window), now = performance.now.bind(performance);
  const st = setTimeout.bind(window), ct = clearTimeout.bind(window);
  let on = false, t = 0, id = 1e9; const frames = new Map(), timers = new Map(), seen = new WeakMap();
  window.requestAnimationFrame = f => on ? (frames.set(++id, f), id) : raf(f);
  window.cancelAnimationFrame = i => { frames.delete(i) || caf(i); };
  window.setTimeout = (f, d = 0, ...a) => on && typeof f === 'function' ? (timers.set(++id, [t + Math.max(0, d), () => f(...a)]), id) : st(f, d, ...a);
  window.clearTimeout = i => { timers.delete(i) || ct(i); };
  performance.now = () => on ? t : now();
  // An animation runs by itself until it is caught: what was born after the clock stopped starts from its beginning.
  const hold = fresh => { for (const a of document.getAnimations()) if (!seen.has(a)) {
    const at = fresh ? 0 : Number(a.currentTime) || 0; a.pause(); a.currentTime = at; seen.set(a, at);
    // The game asks whether a motion still runs; for it a caught one does.
    Object.defineProperty(a, 'playState', { configurable: true, get: () => seen.get(a) >= a.effect.getComputedTiming().endTime ? 'finished' : 'running' }); } };
  const rest = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });
  window.__pas = { start() { t = now(); on = true; hold(false); }, async tap(e) { e.click(); if (on) { await rest(); hold(true); } }, async step(dt) {
    t += dt;
    for (const [i, [due, f]] of [...timers].sort((a, b) => a[1][0] - b[1][0])) if (due <= t && timers.delete(i)) f();
    await rest();
    const due = [...frames.values()]; frames.clear(); for (const f of due) f(t);
    hold(true);
    for (const a of document.getAnimations()) {
      const at = seen.get(a) + dt * a.playbackRate, end = a.effect.getComputedTiming().endTime; seen.set(a, at);
      if (Number.isFinite(end) && at >= end) a.finish(); else a.currentTime = at;
    }
  } };
})()"""

def arguments():
    p = argparse.ArgumentParser(description="Obrazovky a pásy pohybu z běžící hry")
    p.add_argument("soubor"); p.add_argument("--hra", default="http://127.0.0.1:3020"); p.add_argument("--adresa", default="/")
    p.add_argument("--hrac", default="Kuba", help="kdo je přihlášený; prázdné = nikdo"); p.add_argument("--pin", default="2580")
    p.add_argument("--trener", metavar="PIN", help="přihlásí trenéra (místně 2468)")
    p.add_argument("--sirka", type=int, default=390); p.add_argument("--vyska", type=int, default=844); p.add_argument("--hustota", type=float, default=2)
    p.add_argument("--krok", action="append", default=[], help="klepni:SELEKTOR, pis:SELEKTOR=TEXT, cekej:MS, posun:SELEKTOR; poslední krok začíná pás")
    p.add_argument("--snimku", type=int, default=1); p.add_argument("--po", type=float, default=100, help="ms mezi snímky"); p.add_argument("--od", type=float, default=0)
    p.add_argument("--vyrez", help="jen tahle část stránky"); p.add_argument("--sloupcu", type=int, default=6); p.add_argument("--bunka", type=int, default=0, help="šířka snímku v pásu")
    p.add_argument("--klid", action="store_true", help="omezený pohyb v systému"); p.add_argument("--cela", action="store_true", help="celá stránka na výšku")
    p.add_argument("--oblast", type=int, nargs=4, metavar=("X","Y","W","H"), help="výřez v bodech okna")
    p.add_argument("--v-case", action="append", default=[], metavar="MS:SELEKTOR", help="další klepnutí během pásu")
    return p.parse_args()

def step(page, text):
    kind, _, rest = text.partition(":")
    if kind == "cekej": page.wait_for_timeout(float(rest))
    elif kind == "posun": page.locator(rest).first.scroll_into_view_if_needed()
    elif kind == "pis":
        where, _, what = rest.rpartition("="); page.locator(where).first.fill(what)
    elif kind == "klepni":
        spot = page.locator(rest).first; spot.wait_for(timeout=8000)
        # A real click waits for the page's clock, which may be standing.
        spot.scroll_into_view_if_needed(); spot.evaluate("e => window.__pas.tap(e)")
    else: sys.exit(f"Neznám krok „{text}“. Umím klepni:, pis:, cekej:, posun:")

def main():
    a = arguments(); out = Path(a.soubor); errors = []
    # The development server builds a page on its first visit, longer than the browser waits.
    try: urllib.request.urlopen(a.hra + a.adresa, timeout=180).read()
    except urllib.error.HTTPError: pass
    except OSError: sys.exit(f"Na {a.hra} žádná hra neběží. Spusť ji: npm run ukazka")
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        phone = a.sirka < 700
        ctx = browser.new_context(viewport={"width": a.sirka, "height": a.vyska}, device_scale_factor=a.hustota, is_mobile=phone, has_touch=phone,
            locale="cs-CZ", timezone_id="Europe/Prague", reduced_motion="reduce" if a.klid else "no-preference", service_workers="block")
        head = {"origin": a.hra}
        if a.trener: check(ctx.request.post(a.hra + "/api/admin/login", data={"pin": a.trener}, headers=head))
        elif a.hrac:
            player = next((p for p in ctx.request.get(a.hra + "/api/roster").json()["players"] if p["name"] == a.hrac), None)
            if not player: sys.exit(f"Hráč {a.hrac} na soupisce není. Běží hra s ukázkovým týmem? (npm run ukazka)")
            check(ctx.request.post(a.hra + "/api/login", data={"player_id": player["id"], "pin": a.pin}, headers=head))
        page = ctx.new_page(); page.add_init_script(CLOCK)
        page.on("pageerror", lambda e: errors.append(str(e))); page.on("console", lambda m: m.type == "error" and errors.append(m.text))
        page.goto(a.hra + a.adresa, wait_until="load")
        if a.hrac and not a.trener and a.adresa.split("?")[0].split("#")[0] == "/":
            page.locator("main").first.wait_for(timeout=20000)
        page.wait_for_function("() => document.fonts.status === 'loaded' && [...document.images].every(i => i.complete || (i.loading === 'lazy' && i.getBoundingClientRect().top > innerHeight))", timeout=20000); page.wait_for_timeout(700)
        region = dict(zip(("x", "y", "width", "height"), a.oblast)) if a.oblast else None
        def settle():
            # A picture of a window half way in cannot be judged. The mascot never stops, so the wait has an end.
            page.evaluate('''() => Promise.race([new Promise(r => setTimeout(r, 1500)), Promise.allSettled(document.getAnimations()
                .filter(a => a.effect.getComputedTiming().iterations !== Infinity).map(a => a.finished))])''')
            # The bar at the bottom of the window would stand in the middle of a picture of the whole page.
            if a.cela: page.set_viewport_size({"width": a.sirka, "height": max(a.vyska, min(8000, page.evaluate("document.documentElement.scrollHeight")))}); page.wait_for_timeout(300)
        def shot(): return page.locator(a.vyrez).first.screenshot() if a.vyrez else page.screenshot(clip=region, full_page=a.cela)
        if a.snimku == 1:
            for s in a.krok: step(page, s); page.wait_for_timeout(450)
            page.wait_for_function("() => [...document.images].every(i => i.complete || (i.loading === 'lazy' && i.getBoundingClientRect().top > innerHeight))", timeout=20000); settle(); out.write_bytes(shot()); print(out, Image.open(out).size)
        else:
            for s in a.krok[:-1]: step(page, s); page.wait_for_timeout(450)
            box = page.locator(a.vyrez).first.bounding_box() if a.vyrez else region
            page.evaluate("window.__pas.start()")
            if a.krok: step(page, a.krok[-1])
            tick = 1000 / 60; pics, t = [], 0.0
            taps = sorted((float(ms), selector) for ms, selector in (item.split(":", 1) for item in a.v_case))
            while len(pics) < a.snimku:
                while taps and t + 1e-6 >= taps[0][0]:
                    page.locator(taps.pop(0)[1]).first.evaluate("e => window.__pas.tap(e)")
                if t + 1e-6 >= a.od + len(pics) * a.po:
                    if a.vyrez == ".mascot":
                        # Follow the travelling canvas without changing cell size at the edge.
                        box = page.locator(a.vyrez).first.bounding_box()
                        for pos, length, limit in [("x", "width", a.sirka), ("y", "height", a.vyska)]:
                            box[pos] = max(0, min(round(box[pos]), limit - box[length]))
                    pics.append((t, page.screenshot(clip=box) if box else page.screenshot()))
                page.evaluate("dt => window.__pas.step(dt)", tick); t += tick
            strip(pics, out, a.sloupcu, a.bunka)
        wide = page.evaluate("document.documentElement.scrollWidth - innerWidth")
        if wide > 0: print(f"POZOR: stránka je o {wide} bodů širší než okno")
        for e in errors[:5]: print("CHYBA V KONZOLI:", e[:300])
        browser.close()

def check(answer):
    if not answer.ok: sys.exit(f"Přihlášení nevyšlo ({answer.status}): {answer.text()[:200]}")

def strip(pics, out, cols, width):
    pics = [(t, Image.open(io.BytesIO(d)).convert("RGB")) for t, d in pics]; w0, h0 = pics[0][1].size
    w = width or min(w0, 420); h = round(h0 * w / w0); cols = min(cols, len(pics))
    sheet = Image.new("RGB", (cols * (w + 6), -(-len(pics) // cols) * (h + 20)), "#1c1c1c"); draw = ImageDraw.Draw(sheet)
    for n, (t, im) in enumerate(pics):
        x, y = n % cols * (w + 6), n // cols * (h + 20); sheet.paste(im.resize((w, h), Image.LANCZOS), (x, y + 18)); draw.text((x + 3, y + 3), f"{t:.0f} ms", fill="#ffe14a")
    sheet.save(out); print(out, sheet.size, f"{len(pics)} snímků")

if __name__ == "__main__": main()
