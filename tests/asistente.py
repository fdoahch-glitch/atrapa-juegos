import pathlib
from playwright.sync_api import sync_playwright
ruta = pathlib.Path(__file__).resolve().parent.parent / "index.html"
idea = ("Quiero un niño que corre en una pista estilo Subway Surfers, salta obstáculos y recolecta huevos. "
        "Dos mundos jurásicos, cinco especies de dinosaurios, un T-Rex lo persigue y si pierde las vidas lo devora. Con tienda.")
with sync_playwright() as p:
    b = p.chromium.launch(**({"executable_path": "/usr/bin/google-chrome"} if pathlib.Path("/usr/bin/google-chrome").exists() else {})); pg = b.new_page(); pg.goto(ruta.as_uri())
    for v in ["carreras", "2.5d", "movil", "vertical"]:
        pg.click(f'button.op[data-valor="{v}"]'); pg.click("#sigue")
    pg.fill("#idea", idea); pg.click("#sigue"); pg.click("#sigue")
    # el asistente propone lo primero: Interfaz de inicio
    assert "Interfaz de inicio" in pg.inner_text("#asistente")
    pg.click("#asistente [data-add=inicio]")
    assert pg.input_value("#nombre-lienzo") == "Interfaz de inicio"
    # renombrar
    pg.fill("#nombre-lienzo", "Portada"); pg.press("#nombre-lienzo", "Enter")
    assert "Portada" in pg.inner_text("#panel-lienzos")
    # agregar mundo desde el asistente y elegir cámara
    pg.click("#asistente [data-add=mundo]")
    assert pg.inner_text("#panel-lienzos").count("Mundo 1") == 1
    # la pista ya trae una vista elegida; se puede cambiar
    assert "Cámara pendiente" not in pg.inner_text("#asistente")
    pg.select_option("#camara", "Isométrica")
    pg.select_option("#camara", "Carriles desde atrás")
    # botón grande "Crear nueva pista"
    pg.click("#crear-pista")
    assert "Pista 2" in pg.inner_text("#panel-lienzos") and pg.locator("#pista").count() == 1
    pg.click("#btn-borrar-lienzo")
    proy = pg.evaluate("window.__proyecto")
    assert [l["nombre"] for l in proy["lienzos"]] == ["Portada", "Mundo 1"]
    assert proy["lienzos"][1]["camara"] == "Carriles desde atrás"
    print("OK"); b.close()
