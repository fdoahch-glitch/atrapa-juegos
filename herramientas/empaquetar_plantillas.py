"""Genera plantillas.js a partir de plantillas_godot/ (el navegador no puede leer archivos sueltos).
Uso: python3 herramientas/empaquetar_plantillas.py"""
import json, pathlib
raiz = pathlib.Path(__file__).resolve().parent.parent
datos = {f.name: f.read_text(encoding="utf-8") for f in sorted((raiz / "plantillas_godot").iterdir()) if f.is_file()}
js = "// GENERADO por herramientas/empaquetar_plantillas.py. Edita plantillas_godot/ y vuelve a generarlo.\nconst PLANTILLAS = " + json.dumps(datos, ensure_ascii=False, indent=1) + ";\n"
(raiz / "plantillas.js").write_text(js, encoding="utf-8")
print("plantillas.js:", ", ".join(datos))
