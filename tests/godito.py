import pathlib
from playwright.sync_api import sync_playwright
ruta = pathlib.Path(__file__).resolve().parent.parent / "index.html"
with sync_playwright() as p:
    b = p.chromium.launch(**({"executable_path": "/usr/bin/google-chrome"} if pathlib.Path("/usr/bin/google-chrome").exists() else {})); pg = b.new_page(); pg.goto(ruta.as_uri())
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    for v in ["carreras", "2.5d", "movil", "vertical"]:
        pg.click(f'button.op[data-valor="{v}"]'); pg.click("#sigue")
    pg.fill("#idea", "Un niño que corre, salta obstáculos y recolecta huevos. Dos mundos, vidas y una tienda."); pg.click("#sigue"); pg.click("#sigue")
    pg.click("#asistente [data-add=inicio]"); pg.click("#asistente [data-add=personajes]"); pg.click(".lienzo-item >> nth=0")
    g = pg.locator("#godito"); t = g.inner_text()
    assert "Falta un fondo" in t and "Falta el botón Jugar" in t, t
    # "¿dónde está?" marca la herramienta correcta
    pg.click('.gd-item:has-text("botón Jugar") [data-gd=mostrar]')
    assert pg.locator(".luz[data-nueva=boton]").count() == 1
    # "hazlo por mí" para fondo, título y Jugar
    for txt in ["Falta un fondo", "Falta un título", "Falta el botón Jugar"]:
        pg.click(f'.gd-item:has-text("{txt}") [data-gd=hacer]')
    assert "completa" in pg.inner_text("#godito")
    proy = pg.evaluate("window.__proyecto"); caps = proy["lienzos"][0]["capas"]
    jugar = [c for c in caps if c["tipo"] == "boton"][0]
    assert jugar["texto"] == "Jugar" and jugar["destino"] == proy["lienzos"][1]["id"]
    # un botón sin destino vuelve a aparecer en Godito
    pg.click("[data-nueva=boton]"); assert "no lleva a ninguna parte" in pg.inner_text("#godito")
    pg.click('.gd-item:has-text("no lleva") [data-gd=mostrar]'); assert pg.locator(".luz[data-p=destino]").count() == 1
    # cerrar y abrir
    pg.click("#godito-btn"); assert pg.locator("#godito").count() == 0
    assert not errs, errs; print("OK"); b.close()
