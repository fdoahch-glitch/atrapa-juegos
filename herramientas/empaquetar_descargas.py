"""Arma los .zip de descargas/ (proyecto listo y solo el complemento). El botón "Buscar actualización"
descarga descargas/atrapa_estudio.zip desde main, así que ejecútalo antes de subir una versión nueva
(y sube el número de versión en godot-facil/addons/atrapa_estudio/plugin.cfg).
Uso: python3 herramientas/empaquetar_descargas.py"""
import pathlib, zipfile
raiz = pathlib.Path(__file__).resolve().parent.parent
salida = raiz / "descargas"
salida.mkdir(exist_ok=True)


def empaquetar(nombre, base, carpeta):
    with zipfile.ZipFile(salida / nombre, "w", zipfile.ZIP_DEFLATED) as z:
        for f in sorted((base / carpeta).rglob("*")):
            if f.is_file() and ".godot" not in f.parts:
                z.write(f, f.relative_to(base).as_posix())
    print(nombre, (salida / nombre).stat().st_size, "bytes")


empaquetar("godot_facil.zip", raiz, "godot-facil")

# Paquete "todo en uno": lanzador que baja Godot la primera vez + el proyecto.
with zipfile.ZipFile(salida / "CrearJuego.zip", "w", zipfile.ZIP_DEFLATED) as z:
    for f in sorted((raiz / "instalador").iterdir()):
        info = zipfile.ZipInfo("CrearJuego/" + f.name)
        info.external_attr = (0o755 if f.suffix == ".sh" else 0o644) << 16
        info.compress_type = zipfile.ZIP_DEFLATED
        z.writestr(info, f.read_bytes())
    for f in sorted((raiz / "godot-facil").rglob("*")):
        if f.is_file() and ".godot" not in f.parts:
            z.write(f, "CrearJuego/" + f.relative_to(raiz).as_posix())
print("CrearJuego.zip", (salida / "CrearJuego.zip").stat().st_size, "bytes")
empaquetar("atrapa_estudio.zip", raiz / "godot-facil/addons", "atrapa_estudio")
