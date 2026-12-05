// Exportador: convierte el proyecto del estudio en un proyecto Godot 4 real (.zip).
// Godot queda intacto: el resultado se abre y se edita en el editor oficial de Godot.

const GD = {};

GD.color = (hex) => {
  const h = String(hex || "#ffffff").replace("#", "");
  const n = (i) => (parseInt(h.substr(i, 2), 16) / 255).toFixed(3);
  return `Color(${n(0)}, ${n(2)}, ${n(4)}, 1)`;
};
GD.str = (s) => '"' + String(s ?? "").replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n") + '"';
GD.slug = (s) => String(s || "x").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") || "x";
GD.nodo = (s) => String(s || "Nodo").replace(/[.:@/"%]/g, "").trim() || "Nodo";

// Escala del editor (270x480) a Godot (720x1280).
GD.K = 720 / 270;

GD.rutas = (P) => {
  const usadas = new Set(), r = {};
  for (const l of P.lienzos) {
    const dir = TIPOS[l.tipo].mundo ? "mundos" : "pantallas";
    let base = GD.slug(l.nombre), n = base, i = 2;
    while (usadas.has(dir + "/" + n)) n = base + "_" + i++;
    usadas.add(dir + "/" + n);
    r[l.id] = `res://${dir}/${n}.tscn`;
  }
  return r;
};

// destino del estudio -> (accion, ruta, valor) del botón en Godot
GD.accion = (destino, rutas) => {
  if (!destino) return { accion: "ir", destino: "" };
  if (destino.startsWith("@")) {
    const [a, v] = destino.slice(1).split(":");
    return { accion: a, destino: "", valor: v ?? "" };
  }
  return { accion: "ir", destino: rutas[destino] || "" };
};

GD.pantalla = (l, rutas, archivos) => {
  const ext = [], sub = [], nodos = [], nombres = new Set();
  const extId = (tipo, ruta) => {
    let e = ext.find((x) => x.ruta === ruta);
    if (!e) { e = { tipo, ruta, id: `${ext.length + 1}_${GD.slug(ruta.split("/").pop())}` }; ext.push(e); }
    return e.id;
  };
  const unico = (n) => { let b = GD.nodo(n), x = b, i = 2; while (nombres.has(x)) x = b + i++; nombres.add(x); return x; };
  const K = GD.K, px = (v) => (Math.round(v * K * 10) / 10).toFixed(1);
  for (const c of l.capas) {
    const L = [`[node name=${GD.str(unico(c.nombre))} type="%T" parent="."]`];
    if (!c.visible) L.push("visible = false");
    L.push("layout_mode = 0", `offset_left = ${px(c.x)}`, `offset_top = ${px(c.y)}`, `offset_right = ${px(c.x + c.w)}`, `offset_bottom = ${px(c.y + c.h)}`);
    let tipo = "Control";
    if (c.tipo === "fondo") { tipo = "ColorRect"; L.push("mouse_filter = 2", `color = ${GD.color(c.color)}`); }
    if (c.tipo === "texto") {
      tipo = "Label";
      L.push(`theme_override_colors/font_color = ${GD.color(c.color)}`, `theme_override_font_sizes/font_size = ${Math.round((c.tam || 28) * K)}`,
        `text = ${GD.str(c.texto)}`, "horizontal_alignment = 1", "vertical_alignment = 1", "autowrap_mode = 3");
      if (/\{(puntos|monedas|personaje|vidas)\}/.test(c.texto)) L.push(`script = ExtResource("${extId("Script", "res://scripts/texto_vivo.gd")}")`, `plantilla = ${GD.str(c.texto)}`);
    }
    if (c.tipo === "boton") {
      tipo = "Button";
      const sid = `StyleBoxFlat_${c.id}`;
      sub.push(`[sub_resource type="StyleBoxFlat" id="${sid}"]\nbg_color = ${GD.color(c.color)}\ncorner_radius_top_left = 26\ncorner_radius_top_right = 26\ncorner_radius_bottom_right = 26\ncorner_radius_bottom_left = 26`);
      const a = GD.accion(c.destino, rutas);
      L.push("theme_override_colors/font_color = Color(1, 1, 1, 1)", "theme_override_colors/font_hover_color = Color(1, 1, 1, 1)",
        `theme_override_font_sizes/font_size = ${Math.round(17 * K)}`,
        ...["normal", "hover", "pressed", "focus"].map((s) => `theme_override_styles/${s} = SubResource("${sid}")`),
        `text = ${GD.str(c.texto)}`, `script = ExtResource("${extId("Script", "res://scripts/boton.gd")}")`,
        `accion = ${GD.str(a.accion)}`);
      if (a.destino) L.push(`destino = ${GD.str(a.destino)}`);
      if (a.valor) L.push(`valor = ${GD.str(a.valor)}`);
    }
    if (c.tipo === "imagen") {
      tipo = "TextureRect";
      L.push("mouse_filter = 2", "expand_mode = 1", "stretch_mode = 5");
      const m = /^data:image\/(png|jpe?g|webp|gif);base64,(.*)$/.exec(c.src || "");
      if (m) {
        const ruta = `res://imagenes/${c.id}.${m[1] === "jpeg" ? "jpg" : m[1]}`;
        archivos[ruta.slice(6)] = { base64: m[2] };
        L.push(`texture = ExtResource("${extId("Texture2D", ruta)}")`);
      }
    }
    L[0] = L[0].replace("%T", tipo);
    nodos.push(L.join("\n"));
  }
  const cab = `[gd_scene load_steps=${ext.length + sub.length + 1} format=3]`;
  const raiz = `[node name=${GD.str(GD.nodo(l.nombre))} type="Control"]\nlayout_mode = 3\nanchors_preset = 15\nanchor_right = 1.0\nanchor_bottom = 1.0\ngrow_horizontal = 2\ngrow_vertical = 2`;
  return [cab, ...ext.map((e) => `[ext_resource type="${e.tipo}" path="${e.ruta}" id="${e.id}"]`), ...sub, raiz, ...nodos].join("\n\n") + "\n";
};

GD.SCRIPT_MUNDO = { "2d": ["mundo_2d.gd", "Node2D"], "2.5d": ["mundo_carriles.gd", "Node3D"], "3d": ["mundo_3d.gd", "Node3D"] };

GD.mundo = (l, P, i) => {
  const [script, raiz] = GD.SCRIPT_MUNDO[P.formato] || GD.SCRIPT_MUNDO["2d"];
  const m = { ...ajustesMundo(P, l), ...(l.ajustes || {}) };
  const props = [
    `camara = ${GD.str(l.camara || CAMARAS[P.formato][0])}`,
    `correr_solo = ${m.correrSolo ? "true" : "false"}`,
    `velocidad = ${Number(m.velocidad).toFixed(1)}`,
    `longitud = ${Number(m.longitud).toFixed(1)}`,
    `obstaculos = ${m.obstaculos | 0}`,
    `coleccionables = ${m.coleccionables | 0}`,
    `nombre_coleccionable = ${GD.str(m.nombreColeccionable)}`,
    `vidas = ${m.vidas | 0}`,
    `perseguidor = ${m.perseguidor ? "true" : "false"}`,
    `color_cielo = ${GD.color(m.cielo)}`,
    `color_suelo = ${GD.color(m.suelo)}`,
    `color_obstaculo = ${GD.color(m.colorObstaculo)}`,
    `color_coleccionable = ${GD.color(m.colorColeccionable)}`,
    `semilla = ${i + 1}`,
  ];
  return `[gd_scene load_steps=2 format=3]\n\n[ext_resource type="Script" path="res://scripts/${script}" id="1_mundo"]\n\n[node name=${GD.str(GD.nodo(l.nombre))} type="${raiz}"]\nscript = ExtResource("1_mundo")\n${props.join("\n")}\n`;
};

GD.projectGodot = (P, main) => {
  const vert = P.orientacion === "vertical";
  const [w, h] = vert ? [720, 1280] : [1280, 720];
  const [ow, oh] = vert ? [450, 800] : [1120, 630];
  return `; Proyecto creado con Atrapa Juegos Studio. Ábrelo con Godot 4.3 o más nuevo.
config_version=5

[application]

config/name=${GD.str(P.titulo || "Mi juego")}
run/main_scene="${main}"
config/features=PackedStringArray("4.3", "GL Compatibility")

[autoload]

Juego="*res://scripts/juego.gd"

[display]

window/size/viewport_width=${w}
window/size/viewport_height=${h}
window/size/window_width_override=${ow}
window/size/window_height_override=${oh}
window/stretch/mode="canvas_items"
window/stretch/aspect="${P.orientacion === "adaptable" ? "expand" : "keep"}"
window/handheld/orientation=${vert ? 1 : P.orientacion === "horizontal" ? 0 : 6}

[rendering]

renderer/rendering_method="gl_compatibility"
renderer/rendering_method.mobile="gl_compatibility"
`;
};

GD.juego = (P, rutas) => {
  const ruta = (tipo) => { const l = P.lienzos.find((x) => x.tipo === tipo); return l ? rutas[l.id] : ""; };
  const mundos = P.lienzos.filter((l) => TIPOS[l.tipo].mundo).map((l) => GD.str(rutas[l.id]));
  const pers = (P.personajes || []).map((p) => `{"nombre": ${GD.str(p.nombre)}, "color": ${GD.color(p.color)}}`);
  return PLANTILLAS["juego.gd"]
    .replace("%MUNDOS%", mundos.join(", "))
    .replace("%PERSONAJES%", pers.join(",\n\t") || `{"nombre": "Jugador", "color": Color(1, 0.54, 0.24, 1)}`)
    .replace("%INICIO%", GD.str(ruta("inicio")))
    .replace("%PERSONAJES_PANTALLA%", GD.str(ruta("personajes")))
    .replace("%PAUSA%", GD.str(ruta("pausa")))
    .replace("%GAMEOVER%", GD.str(ruta("gameover")))
    .replace("%RESULTADOS%", GD.str(ruta("resultados")));
};

// Devuelve { "ruta/archivo": "texto" | {base64} }
function exportarGodot(P) {
  const rutas = GD.rutas(P), archivos = {};
  P.lienzos.forEach((l, i) => {
    const r = rutas[l.id].slice(6);
    archivos[r] = TIPOS[l.tipo].mundo ? GD.mundo(l, P, i) : GD.pantalla(l, rutas, archivos);
  });
  const ini = P.lienzos.find((l) => l.tipo === "inicio") || P.lienzos.find((l) => !TIPOS[l.tipo].mundo) || P.lienzos[0];
  archivos["project.godot"] = GD.projectGodot(P, ini ? rutas[ini.id] : "");
  archivos["scripts/juego.gd"] = GD.juego(P, rutas);
  for (const f of ["boton.gd", "texto_vivo.gd", "mundo_2d.gd", "mundo_carriles.gd", "mundo_3d.gd"]) archivos["scripts/" + f] = PLANTILLAS[f];
  archivos["proyecto.json"] = JSON.stringify(P, null, 2);
  archivos["LEEME.txt"] = PLANTILLAS["LEEME.txt"];
  archivos[".gitignore"] = ".godot/\n";
  return archivos;
}

// ---- ZIP sin compresión (no necesita librerías) ----
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b) { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }

function crearZip(archivos, carpeta) {
  const enc = new TextEncoder(), partes = [], central = [];
  let off = 0;
  for (const [ruta, cont] of Object.entries(archivos)) {
    const nom = enc.encode(carpeta + "/" + ruta);
    const datos = typeof cont === "string" ? enc.encode(cont) : Uint8Array.from(atob(cont.base64), (ch) => ch.charCodeAt(0));
    const crc = crc32(datos), loc = new DataView(new ArrayBuffer(30));
    [[0, 0x04034b50, 4], [4, 20, 2], [6, 0x0800, 2], [8, 0, 2], [10, 0, 2], [12, 0x21, 2], [14, crc, 4], [18, datos.length, 4], [22, datos.length, 4], [26, nom.length, 2], [28, 0, 2]]
      .forEach(([o, v, s]) => (s === 4 ? loc.setUint32(o, v, true) : loc.setUint16(o, v, true)));
    const cen = new DataView(new ArrayBuffer(46));
    [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [8, 0x0800, 2], [10, 0, 2], [12, 0, 2], [14, 0x21, 2], [16, crc, 4], [20, datos.length, 4], [24, datos.length, 4], [28, nom.length, 2], [30, 0, 2], [32, 0, 2], [34, 0, 2], [36, 0, 2], [38, 0, 4], [42, off, 4]]
      .forEach(([o, v, s]) => (s === 4 ? cen.setUint32(o, v, true) : cen.setUint16(o, v, true)));
    partes.push(new Uint8Array(loc.buffer), nom, datos);
    central.push(new Uint8Array(cen.buffer), nom);
    off += 30 + nom.length + datos.length;
  }
  const tamC = central.reduce((s, x) => s + x.length, 0), fin = new DataView(new ArrayBuffer(22)), n = Object.keys(archivos).length;
  [[0, 0x06054b50, 4], [4, 0, 2], [6, 0, 2], [8, n, 2], [10, n, 2], [12, tamC, 4], [16, off, 4], [20, 0, 2]]
    .forEach(([o, v, s]) => (s === 4 ? fin.setUint32(o, v, true) : fin.setUint16(o, v, true)));
  return new Blob([...partes, ...central, new Uint8Array(fin.buffer)], { type: "application/zip" });
}

function descargarGodot(P) {
  const nombre = GD.slug(P.titulo || "mi_juego");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(crearZip(exportarGodot(P), nombre));
  a.download = nombre + "_godot.zip";
  a.click();
}
