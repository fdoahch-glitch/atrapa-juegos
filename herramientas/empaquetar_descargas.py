"""Arma los .zip de descargas/: AtrapaJuegos.zip (el programa visual) y, para modo avanzado, el proyecto Godot y el complemento. El botón "Buscar actualización"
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

# El programa visual: "Atrapa Juegos.bat" abre app/index.html en su propia ventana (Edge en modo aplicación).
APP = ["index.html", "style.css", "icono.ico", "version.json"] + [p.name for p in sorted(raiz.glob("*.js"))]
with zipfile.ZipFile(salida / "AtrapaJuegos.zip", "w", zipfile.ZIP_DEFLATED) as z:
    for f in sorted((raiz / "programa").iterdir()):
        datos = f.read_bytes()
        if f.suffix in (".bat", ".txt"):  # Windows quiere saltos de línea CRLF
            datos = datos.replace(b"\r\n", b"\n").replace(b"\n", b"\r\n")
        z.writestr("AtrapaJuegos/" + f.name, datos)
    for n in APP:
        z.write(raiz / n, "AtrapaJuegos/app/" + n)
print("AtrapaJuegos.zip", (salida / "AtrapaJuegos.zip").stat().st_size, "bytes")
empaquetar("atrapa_estudio.zip", raiz / "godot-facil/addons", "atrapa_estudio")
