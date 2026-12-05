import pathlib
from playwright.sync_api import sync_playwright
ruta = pathlib.Path(__file__).resolve().parent.parent / "index.html"
idea = "Quiero un niño que corre, salta obstáculos y recolecta huevos. Dos mundos, vidas y una tienda."
with sync_playwright() as p:
    b = p.chromium.launch(**({"executable_path": "/usr/bin/google-chrome"} if pathlib.Path("/usr/bin/google-chrome").exists() else {})); pg = b.new_page(); pg.goto(ruta.as_uri())
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    for v in ["carreras", "2.5d", "movil", "vertical"]:
        pg.click(f'button.op[data-valor="{v}"]'); pg.click("#sigue")
    pg.fill("#idea", idea); pg.click("#sigue"); pg.click("#sigue")
    pg.click("#asistente [data-add=inicio]")                 # Portada
    pg.click("#asistente [data-add=personajes]")             # segundo lienzo
    pg.click(".lienzo-item >> nth=0")
    pg.click("[data-nueva=boton]"); pg.click("[data-nueva=fondo]"); pg.click("[data-nueva=texto]")
    pr = pg.evaluate("window.__proyecto")["lienzos"][0]["capas"]
    assert [c["tipo"] for c in pr] == ["fondo", "boton", "texto"], pr   # el fondo queda abajo
    # editar el botón: destino y texto
    pg.click("[data-fila] .nom >> nth=1")                    # lista invertida: texto, fondo?, botón
    nom = pg.input_value("[data-p=nombre]")
    if nom != "Botón":
        pg.click("[data-fila] .nom >> text=Botón")
    pg.fill("[data-p=texto]", "Jugar ya"); pg.press("[data-p=texto]", "Tab")
    pg.select_option("[data-p=destino]", label="Elección de personajes")
    # arrastrar el botón
    box = pg.locator(".capa.selc").bounding_box(); x0 = pg.input_value("[data-p=x][data-num]")
    pg.mouse.move(box["x"] + 10, box["y"] + 10); pg.mouse.down(); pg.mouse.move(box["x"] + 50, box["y"] + 40, steps=4); pg.mouse.up()
    assert int(pg.input_value("[data-p=x][data-num]")) != int(x0)
    # ocultar, bloquear y borrar la capa de texto
    pg.click("[data-acc=ver] >> nth=0"); pg.click("[data-acc=borrar] >> nth=0")
    caps = pg.evaluate("window.__proyecto")["lienzos"][0]["capas"]
    assert [c["tipo"] for c in caps] == ["fondo", "boton"]
    bt = caps[1]; assert bt["texto"] == "Jugar ya" and bt["destino"] == pg.evaluate("window.__proyecto")["lienzos"][1]["id"]
    assert not errs, errs
    print("OK"); b.close()
