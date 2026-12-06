"""Prueba de punta a punta: idea -> pantallas con Godito -> personajes -> mundos -> Probar -> Exportar a Godot.
Revisa además que el proyecto Godot exportado sea coherente (rutas, recursos, propiedades de los scripts)."""
import io, json, pathlib, re, sys, tempfile, zipfile
from playwright.sync_api import sync_playwright

raiz = pathlib.Path(__file__).resolve().parent.parent
ruta = raiz / "index.html"
fotos = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
idea = ("Un niño corre en una pista estilo Subway Surfers, salta obstáculos y recolecta huevos. "
        "Dos mundos jurásicos, tres especies de dinosaurios, un T-Rex lo persigue, tiene vidas y una tienda.")


def foto(pg, nombre):
    if fotos:
        pg.screenshot(path=str(fotos / f"{nombre}.png"))


def revisar_godot(archivos):
    """Comprobaciones estáticas del proyecto exportado (sin abrir Godot)."""
    assert "project.godot" in archivos
    main = re.search(r'run/main_scene="(res://[^"]+)"', archivos["project.godot"]).group(1)
    assert main[6:] in archivos, main
    for nombre, txt in archivos.items():
        if not isinstance(txt, str):
            continue
        for r in re.findall(r'"(res://[^"]+)"', txt):
            assert r[6:] in archivos, f"{nombre} apunta a {r}, que no existe"
        if nombre.endswith(".tscn"):
            ids = set(re.findall(r'\[ext_resource [^\]]*id="([^"]+)"\]', txt))
            usados = set(re.findall(r'ExtResource\("([^"]+)"\)', txt))
            assert usados <= ids, (nombre, usados - ids)
            subs = set(re.findall(r'\[sub_resource [^\]]*id="([^"]+)"\]', txt))
            assert set(re.findall(r'SubResource\("([^"]+)"\)', txt)) <= subs, nombre
            # propiedades puestas en nodos con script deben existir como @export en ese script
            for bloque in re.split(r"\n(?=\[node )", txt):
                m = re.search(r'script = ExtResource\("([^"]+)"\)', bloque)
                if not m:
                    continue
                spath = re.search(r'\[ext_resource type="Script" path="res://([^"]+)" id="%s"\]' % re.escape(m.group(1)), txt).group(1)
                exports = set(re.findall(r"@export\S*(?:\([^)]*\))? var (\w+)", archivos[spath]))
                for prop in re.findall(r"^(\w+) = ", bloque, re.M):
                    base = {"script", "layout_mode", "offset_left", "offset_top", "offset_right", "offset_bottom", "text", "visible",
                            "horizontal_alignment", "vertical_alignment", "autowrap_mode"}
                    assert prop in exports or prop in base, f"{nombre}: {prop} no es @export en {spath}"
        if nombre.endswith(".gd"):
            for i, linea in enumerate(txt.split("\n"), 1):
                assert not re.match(r"^ +\S", linea), f"{nombre}:{i} usa espacios para indentar"
            assert not re.search(r"%[A-Z_]+%", txt), f"{nombre}: quedó un marcador %...% sin reemplazar"
    acciones = re.search(r'@export_enum\(([^)]*)\) var accion', archivos["scripts/boton.gd"]).group(1)
    for nombre, txt in archivos.items():
        if nombre.endswith(".tscn"):
            for a in re.findall(r'^accion = "(\w+)"', txt, re.M):
                assert f'"{a}"' in acciones, a


with sync_playwright() as p:
    nav = {"executable_path": "/usr/bin/google-chrome"} if pathlib.Path("/usr/bin/google-chrome").exists() else {}
    b = p.chromium.launch(**nav)
    pg = b.new_page(viewport={"width": 1400, "height": 900}, accept_downloads=True)
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(ruta.as_uri())
    for v in ["carreras", "2.5d", "movil", "vertical"]:
        pg.click(f'button.op[data-valor="{v}"]'); pg.click("#sigue")
    pg.fill("#idea", idea); pg.click("#sigue"); pg.click("#sigue")

    # el asistente agrega todo lo que propone
    for _ in range(12):
        if pg.locator("#asistente [data-add]").count() == 0:
            break
        pg.click("#asistente [data-add] >> nth=0")
    proy = pg.evaluate("window.__proyecto")
    tipos = [l["tipo"] for l in proy["lienzos"]]
    for t in ["inicio", "personajes", "mundo", "tienda", "gameover", "pausa", "resultados"]:
        assert t in tipos, (t, tipos)
    assert tipos.count("mundo") == 2 and len(proy["personajes"]) == 3

    # personajes: renombrar el primero
    pg.click("#item-personajes")
    pg.fill("[data-pi='0'][data-pk=nombre]", "Rex"); pg.press("[data-pi='0'][data-pk=nombre]", "Tab")
    assert pg.evaluate("window.__proyecto")["personajes"][0]["nombre"] == "Rex"

    # en cada pantalla, Godito lo completa todo con "Hazlo por mí"
    n = len(proy["lienzos"])
    for i in range(n):
        pg.click(f".lienzo-item[data-id] >> nth={i}")
        for _ in range(15):
            if pg.locator("#godito [data-gd=hacer]").count() == 0:
                break
            pg.click("#godito [data-gd=hacer] >> nth=0")
        assert pg.locator("#godito [data-gd=hacer]").count() == 0, pg.inner_text("#godito")
    foto(pg, "1_estudio")
    proy = pg.evaluate("window.__proyecto")
    pers = next(l for l in proy["lienzos"] if l["tipo"] == "personajes")
    assert sorted(c["destino"] for c in pers["capas"] if c["tipo"] == "boton" and c["destino"].startswith("@personaje"))[:3] == ["@personaje:0", "@personaje:1", "@personaje:2"]
    assert all(l.get("camara") for l in proy["lienzos"] if l["tipo"] == "mundo")
    assert pg.locator("#etapas button.ok").count() >= 4, pg.inner_text("#etapas")

    # editor de mundos: cambiar vidas y probar este mundo
    pg.click(".lienzo-item:has-text('Mundo 1')")
    # lienzo de pista: un toque en la paleta pone la pieza, y arrastrar también
    antes = pg.locator("#pista .pz").count()
    pg.click("[data-pieza=obstaculo]")
    src = pg.locator("[data-pieza=enemigo]").bounding_box(); dst = pg.locator("#pista-scroll").bounding_box()
    pg.mouse.move(src["x"] + 10, src["y"] + 10); pg.mouse.down()
    pg.mouse.move(dst["x"] + dst["width"] / 2, dst["y"] + 150, steps=8); pg.mouse.up()
    assert pg.locator("#pista .pz").count() == antes + 2
    pg.click("[data-pz-acc=borrar]")
    assert pg.locator("#pista .pz").count() == antes + 1
    pg.click("details.mas summary")
    pg.fill("[data-m=nombreColeccionable]", "Huevitos"); pg.press("[data-m=nombreColeccionable]", "Tab")
    pg.locator("input[type=range][data-m=vidas]").fill("5")
    m1 = next(l for l in pg.evaluate("window.__proyecto")["lienzos"] if l["nombre"] == "Mundo 1")
    assert m1["ajustes"]["vidas"] == 5 and m1["ajustes"]["nombreColeccionable"] == "Huevitos", m1
    foto(pg, "2_mundo")
    pg.click("#probar-mundo")
    assert pg.locator("#pr-canvas").count() == 1
    pg.wait_for_timeout(400)
    pg.click("#pr-cerrar")

    # Probar: portada -> Jugar -> personajes -> elegir -> mundo -> pausa -> continuar
    pg.click("#btn-probar")
    assert pg.locator("#probar .pr-ui").count() == 1
    foto(pg, "3_probar_portada")
    pg.click("#probar .capa:has-text('Jugar')")
    pg.click("#probar .capa:has-text('Rex')")
    assert pg.locator("#pr-canvas").count() == 1
    pg.wait_for_timeout(600)
    pg.keyboard.press("ArrowLeft"); pg.keyboard.press("Space"); pg.wait_for_timeout(400)
    foto(pg, "4_probar_mundo")
    pg.keyboard.press("Escape")
    assert pg.locator("#pr-pausa").count() == 1
    foto(pg, "5_pausa")
    pg.click("#pr-pausa .capa:has-text('Continuar')")
    assert pg.locator("#pr-pausa").count() == 0
    pg.click("#pr-cerrar")
    assert pg.locator("#probar").count() == 0

    # Exportar: descarga un .zip válido con un proyecto Godot coherente
    assert pg.locator("#btn-exportar").count() == 0  # Godot no se ve salvo en modo avanzado
    pg.check("#avanzado")
    with pg.expect_download() as d:
        pg.click("#btn-exportar")
    datos = pathlib.Path(d.value.path()).read_bytes()
    z = zipfile.ZipFile(io.BytesIO(datos))
    assert z.testzip() is None
    nombres = z.namelist()
    carpeta = nombres[0].split("/")[0]
    archivos = {n[len(carpeta) + 1:]: z.read(n).decode("utf-8") for n in nombres}
    revisar_godot(archivos)
    assert len([n for n in archivos if n.startswith("mundos/")]) == 2
    assert 'Juego="*res://scripts/juego.gd"' in archivos["project.godot"]
    assert "Rex" in archivos["scripts/juego.gd"]
    if fotos:
        destino = fotos / "export"
        z.extractall(destino)
    assert "✓ 📦" in pg.inner_text("#etapas")

    # guardado automático: al recargar se puede continuar
    pg.goto(ruta.as_uri())
    assert pg.locator("#continuar").count() == 1
    pg.click("#continuar")
    assert len(pg.evaluate("window.__proyecto")["lienzos"]) == n
    assert not errs, errs
    print("OK")
    b.close()
