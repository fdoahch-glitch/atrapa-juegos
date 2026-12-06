// Estudio: panel de lienzos (estilo Canva) + asistente que detecta qué falta.
const TIPOS = {
  inicio:     { nombre: "Interfaz de inicio" },
  personajes: { nombre: "Elección de personajes" },
  tienda:     { nombre: "Tienda" },
  mundo:      { nombre: "Mundo", mundo: true },
  dificultad: { nombre: "Elección de dificultad" },
  pausa:      { nombre: "Pantalla de pausa" },
  gameover:   { nombre: "Game Over" },
  resultados: { nombre: "Resultados" },
};

const CAMARAS = {
  "2d":   ["Lateral fija", "Lateral que sigue al jugador", "Vista desde arriba"],
  "2.5d": ["Carriles desde atrás", "Lateral que sigue al jugador", "Isométrica"],
  "3d":   ["Tercera persona", "Primera persona", "Desde arriba"],
};

let P = null;      // proyecto
let sel = null;    // id de lienzo seleccionado
let seq = 0;
let capaSel = null; // id de capa seleccionada
let eligePantalla = false; // muestra la lista de pantallas para crear
const ICONO = { inicio: "🏠", personajes: "🧍", tienda: "🛒", mundo: "🌍", dificultad: "🎚", pausa: "⏸", gameover: "💀", resultados: "🏆" };

const tiene = (tipo) => P.lienzos.filter((l) => l.tipo === tipo);
const hay = (clave) => P.elementos.find((e) => e.clave === clave);

function sugerencias() {
  const s = [];
  const add = (tipo, porque, nombre) => s.push({ tipo, porque, nombre: nombre || TIPOS[tipo].nombre });
  if (!tiene("inicio").length) add("inicio", "Es la primera pantalla que ve el jugador: Jugar, Tienda, Personajes.");
  if ((hay("personajes") || hay("creador_personaje")) && !tiene("personajes").length)
    add("personajes", "Tu idea tiene personajes: aquí se elige con cuál jugar.");
  if (hay("dificultad") && !tiene("dificultad").length)
    add("dificultad", "Mencionaste dificultad: pantalla para elegirla antes de jugar.");
  const nMundos = hay("mundos") ? hay("mundos").valor : 1;
  const hechos = tiene("mundo").length;
  if (hechos < nMundos) add("mundo", `Tu juego tiene ${nMundos} mundos; faltan ${nMundos - hechos}.`, `Mundo ${hechos + 1}`);
  if (hay("tienda") && !tiene("tienda").length) add("tienda", "Mencionaste una tienda para gastar lo que se recolecta.");
  if (hay("vidas") && !tiene("gameover").length) add("gameover", "Hay vidas: define qué pasa cuando se acaban.");
  if (tiene("mundo").length && !tiene("pausa").length) add("pausa", "Todo juego necesita pausar.");
  if (tiene("gameover").length && !tiene("resultados").length) add("resultados", "Muestra puntaje y huevos al terminar.");
  const sinCamara = tiene("mundo").find((l) => !l.camara);
  return { sin: sinCamara, faltan: s };
}

function agregar(tipo, nombre) {
  const l = { id: "l" + ++seq, tipo, nombre: nombre || TIPOS[tipo].nombre };
  if (TIPOS[tipo].mundo) { l.camara = P.formato === "2d" ? CAMARAS["2d"][1] : CAMARAS[P.formato][0]; l.ajustes = {}; } // cámara por defecto: nadie tiene que elegirla
  else l.capas = [];
  capaSel = null;
  P.lienzos.push(l);
  sel = l.id;
  dibujar();
}

const esc = (v) => String(v ?? "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const TAM = () => (P.orientacion === "vertical" ? { w: 270, h: 480 } : { w: 480, h: 270 });
const ETIQ = { fondo: "Fondo", texto: "Texto", boton: "Botón", imagen: "Imagen" };

function nuevaCapa(cur, tipo, src, extra) {
  gd.luz = null;
  const t = TAM();
  const def = {
    fondo:  { x: 0, y: 0, w: t.w, h: t.h, color: "#bfe3ff" },
    texto:  { x: 20, y: 40, w: t.w - 40, h: 44, texto: "Mi título", color: "#222222", tam: 28 },
    boton:  { x: Math.round((t.w - 140) / 2), y: Math.round(t.h / 2), w: 140, h: 44, texto: "Jugar", color: "#ff8a3d", destino: "" },
    imagen: { x: 20, y: 100, w: 120, h: 120, src: src || "" },
  }[tipo];
  const c = { id: "c" + ++seq, tipo, nombre: ETIQ[tipo], visible: true, bloqueada: false, ...def, ...(extra || {}) };
  if (tipo === "boton") { const n = cur.capas.filter((x) => x.tipo === "boton").length; c.y = Math.min(c.y + n * 54, t.h - 56); }
  if (tipo === "fondo") cur.capas.unshift(c); else cur.capas.push(c);
  capaSel = c.id;
  dibujar();
}

function htmlCapa(c) {
  const pos = `left:${c.x}px;top:${c.y}px;width:${c.w}px;height:${c.h}px;`;
  let est = "", cont = "";
  if (c.tipo === "fondo") est = `background:${c.color};`;
  if (c.tipo === "texto") { est = `color:${c.color};font-size:${c.tam}px;`; cont = esc(c.texto); }
  if (c.tipo === "boton") { est = `background:${c.color};color:#fff;border-radius:10px;font-weight:700;`; cont = esc(c.texto); }
  if (c.tipo === "imagen") cont = c.src ? `<img src="${c.src}" draggable="false">` : "Imagen";
  return `<div class="capa ${c.id === capaSel ? "selc" : ""} ${c.bloqueada ? "bloq" : ""}" data-cid="${c.id}" style="${pos}${est}">${cont}</div>`;
}

// Acciones especiales de un botón (además de ir a otro lienzo).
function especiales() {
  const out = [["@continuar", "▶ Continuar el juego (quita la pausa)"], ["@reintentar", "↺ Reintentar el mundo"], ["@siguiente", "⏭ Siguiente mundo"],
    ["@dificultad:facil", "😊 Elegir dificultad Fácil"], ["@dificultad:normal", "🙂 Elegir dificultad Normal"], ["@dificultad:dificil", "😈 Elegir dificultad Difícil"]];
  (P.personajes || []).forEach((p, i) => out.push([`@personaje:${i}`, `🧍 Elegir a ${p.nombre} y jugar`]));
  out.push(["@salir", "⏻ Salir del juego"]);
  return out;
}

function propiedades(c, cur) {
  const dest = P.lienzos.filter((l) => l.id !== cur.id);
  const num = (k, n) => `<label>${n}<input type="number" data-p="${k}" data-num="1" value="${c[k]}"></label>`;
  const NODO = { fondo: "ColorRect", texto: "Label", boton: "Button", imagen: "TextureRect" };
  return `<h4>Propiedades</h4>
    <label>Nombre<input data-p="nombre" value="${esc(c.nombre)}"></label>
    ${c.tipo === "texto" || c.tipo === "boton" ? `<label>Texto<input data-p="texto" value="${esc(c.texto)}"></label>` : ""}
    ${c.tipo !== "imagen" ? `<label>Color<input type="color" data-p="color" value="${c.color}"></label>` : ""}
    ${c.tipo === "boton" ? `<label>Al presionar ir a<select data-p="destino"><option value="">Nada</option><optgroup label="Pantallas y mundos">${dest.map((l) => `<option value="${l.id}" ${c.destino === l.id ? "selected" : ""}>${esc(l.nombre)}</option>`).join("")}</optgroup><optgroup label="Acciones">${especiales().map(([v, n]) => `<option value="${v}" ${c.destino === v ? "selected" : ""}>${esc(n)}</option>`).join("")}</optgroup></select></label>` : ""}
    ${c.tipo === "texto" ? `<p class="nota">Truco: escribe {puntos}, {monedas}, {vidas} o {personaje} y el texto se actualiza solo en el juego.</p>` : ""}
    ${P.avanzado && c.tipo === "texto" ? num("tam", "Tamaño de letra") : ""}
    <details ${P.avanzado ? "open" : ""}><summary>Posición y tamaño exactos</summary><div class="xy">${num("x", "X")}${num("y", "Y")}${num("w", "Ancho")}${num("h", "Alto")}</div></details>
    ${P.avanzado ? `<p class="nota">En Godot: nodo <code>${NODO[c.tipo]}</code>${c.tipo === "boton" ? " con el script <code>boton.gd</code>" : ""}.</p>` : ""}`;
}

function centro(cur) {
  if (sel === "@personajes") return editorPersonajes();
  if (!cur) return `<div class="lienzo-vacio">Elige o agrega un lienzo para empezar.</div>`;
  const cab = `<input id="nombre-lienzo" value="${esc(cur.nombre)}" title="Cambia el nombre">${P.avanzado ? `<p class="nota">Tipo: ${TIPOS[cur.tipo].nombre}</p>` : ""}`;
  if (TIPOS[cur.tipo].mundo) return cab + editorMundo(cur);
  const t = TAM();
  const capa = cur.capas.find((c) => c.id === capaSel);
  const lista = [...cur.capas].reverse().map((c) => `<div class="fila ${c.id === capaSel ? "sel" : ""}" data-fila="${c.id}">
      <span class="nom">${esc(c.nombre)}</span>
      <button data-acc="subir" data-id="${c.id}" title="Subir">↑</button><button data-acc="bajar" data-id="${c.id}" title="Bajar">↓</button>
      <button data-acc="ver" data-id="${c.id}" title="Mostrar u ocultar">${c.visible ? "👁" : "—"}</button>
      <button data-acc="bloq" data-id="${c.id}" title="Bloquear">${c.bloqueada ? "🔒" : "🔓"}</button>
      <button data-acc="borrar" data-id="${c.id}" title="Borrar">✕</button></div>`).join("");
  return cab + `<div class="herr">
      <button data-nueva="fondo">+ Fondo</button><button data-nueva="texto">+ Texto</button><button data-nueva="boton">+ Botón</button>
      <button id="btn-imagen">+ Imagen</button><input type="file" id="archivo" accept="image/*" hidden></div>
    <div class="editor">
      <div id="lienzo" style="width:${t.w}px;height:${t.h}px">${cur.capas.filter((c) => c.visible).map(htmlCapa).join("")}</div>
      <div class="cols"><h4>Capas</h4><div id="capas">${lista || "<p class='nota'>Sin capas. Agrega un fondo.</p>"}</div>${capa ? propiedades(capa, cur) : ""}</div>
    </div>`;
}

function enganchar(cur) {
  if (sel === "@personajes") return engancharPersonajes();
  if (cur && TIPOS[cur.tipo].mundo) return engancharMundo(cur);
  if (!cur) return;
  document.querySelectorAll("[data-nueva]").forEach((b) => (b.onclick = () => nuevaCapa(cur, b.dataset.nueva)));
  const arch = document.getElementById("archivo");
  document.getElementById("btn-imagen").onclick = () => arch.click();
  arch.onchange = () => {
    const f = arch.files[0]; if (!f) return;
    const r = new FileReader(); r.onload = () => nuevaCapa(cur, "imagen", r.result); r.readAsDataURL(f);
  };
  document.querySelectorAll("[data-fila] .nom").forEach((e) => (e.onclick = () => { capaSel = e.parentElement.dataset.fila; dibujar(); }));
  document.querySelectorAll("[data-acc]").forEach((b) => (b.onclick = () => {
    const i = cur.capas.findIndex((c) => c.id === b.dataset.id), c = cur.capas[i], a = b.dataset.acc;
    if (a === "subir" && i < cur.capas.length - 1) [cur.capas[i], cur.capas[i + 1]] = [cur.capas[i + 1], cur.capas[i]];
    if (a === "bajar" && i > 0) [cur.capas[i], cur.capas[i - 1]] = [cur.capas[i - 1], cur.capas[i]];
    if (a === "ver") c.visible = !c.visible;
    if (a === "bloq") c.bloqueada = !c.bloqueada;
    if (a === "borrar") { cur.capas.splice(i, 1); if (capaSel === c.id) capaSel = null; }
    dibujar();
  }));
  document.querySelectorAll("[data-p]").forEach((el) => (el.onchange = () => {
    const c = cur.capas.find((x) => x.id === capaSel);
    if (el.dataset.p === "destino") gd.luz = null;
    c[el.dataset.p] = el.dataset.num ? Number(el.value) : el.value;
    dibujar();
  }));
  document.querySelectorAll(".capa").forEach((el) => (el.onpointerdown = (ev) => {
    const c = cur.capas.find((x) => x.id === el.dataset.cid);
    const cambio = capaSel !== c.id; capaSel = c.id;
    if (c.bloqueada) { dibujar(); return; }
    const ox = ev.clientX - c.x, oy = ev.clientY - c.y; let movio = false;
    el.setPointerCapture(ev.pointerId);
    el.onpointermove = (e) => { movio = true; c.x = Math.round(e.clientX - ox); c.y = Math.round(e.clientY - oy); el.style.left = c.x + "px"; el.style.top = c.y + "px"; };
    el.onpointerup = () => { el.onpointermove = el.onpointerup = null; if (movio || cambio) dibujar(); };
  }));
}

// ---- Godito: asistente contextual de la pantalla en que estás ----
const gd = { abierto: true, msg: "", luz: null };

function pendientes(cur) {
  if (!cur) return [];
  if (TIPOS[cur.tipo].mundo) {
    const out = [];
    if (!cur.camara) out.push({ m: "Falta elegir la cámara", c: "Decide cómo se verá el mundo. Si no sabes, usa la primera.", h: "camara", accion: () => { cur.camara = CAMARAS[P.formato][0]; } });
    const pz = asegurarPiezas(cur), modo = modoMundo(cur), g = geoPista(cur);
    const hayP = (t) => pz.some((p) => p.t === t);
    const ultimo = () => pz.reduce((m, p) => Math.max(m, modo === "carriles" ? p.y : p.x), 0);
    const centro = () => (modo === "lateral" ? [Math.round(ultimo() + 300), Math.round(g.suelo - 150)] : modo === "carriles" ? [0, Math.round(ultimo() + 15)] : [+(g.lado / 2).toFixed(1), +(g.lado / 2).toFixed(1)]);
    const poner = (t, n) => () => { for (let i = 0; i < n; i++) { const [x, y] = centro(); const p = nuevaPieza(t, modo === "carriles" ? (i % 3) - 1 : x, t === "obstaculo" && modo === "lateral" ? g.suelo - 30 : y); if (modo === "arriba") { p.x = +(1 + Math.random() * (g.lado - 2)).toFixed(1); p.y = +(1 + Math.random() * (g.lado - 2)).toFixed(1); } pz.push(p); } };
    const nombre = ajustes(cur).nombreColeccionable.toLowerCase();
    if (modo !== "carriles" && !hayP("jugador")) out.push({ m: "Falta el jugador", c: "Arrastra al 🧒 Jugador donde empieza la pista.", h: "pieza-jugador", accion: () => { const [x, y] = modo === "lateral" ? [150, g.suelo - 40] : [g.lado / 2, g.lado - 2]; pz.push(nuevaPieza("jugador", x, y)); } });
    if (!hayP("meta")) out.push({ m: "Falta la meta", c: "Sin 🏁 meta no se puede ganar.", h: "pieza-meta", accion: () => { const a = ajustes(cur); pz.push(modo === "lateral" ? nuevaPieza("meta", a.longitud, g.suelo - 120) : modo === "carriles" ? nuevaPieza("meta", 0, a.longitud) : nuevaPieza("meta", g.lado / 2, 2)); } });
    if (!hayP("moneda")) out.push({ m: "No hay nada que recoger", c: `Pon ${nombre} ⭐ para sumar puntos.`, h: "pieza-moneda", accion: poner("moneda", 5) });
    if (!hayP("obstaculo") && !hayP("enemigo")) out.push({ m: "No hay obstáculos", c: "Sin 🌵 obstáculos la pista es muy fácil.", h: "pieza-obstaculo", accion: poner("obstaculo", 3) });
    return out;
  }
  const caps = cur.capas, out = [];
  const hayT = (t) => caps.some((c) => c.tipo === t);
  const apunta = (id) => caps.some((c) => c.tipo === "boton" && c.destino === id);
  const titulo = TIPOS[cur.tipo].nombre;
  if (!hayT("fondo")) out.push({ m: "Falta un fondo", c: "Un color o una imagen de fondo hace que la pantalla se vea completa.", h: "fondo", preset: { nombre: "Fondo" } });
  if (!hayT("texto")) out.push({ m: "Falta un título", c: `Escribe qué pantalla es: «${titulo}».`, h: "texto", preset: { nombre: "Título", texto: titulo } });
  const falta = (re, m, c, preset) => { if (!caps.some((x) => x.tipo === "boton" && (re.test(x.texto || "") || x.destino === preset.destino))) out.push({ m, c, h: "boton", preset }); };
  const ini0 = tiene("inicio")[0];
  if (cur.tipo === "pausa") falta(/continuar/i, "Falta el botón Continuar", "Para volver al juego después de pausar.", { nombre: "Botón Continuar", texto: "Continuar", destino: "@continuar" });
  if (cur.tipo === "gameover") falta(/reintentar|otra vez/i, "Falta el botón Reintentar", "Para jugar de nuevo el mismo mundo.", { nombre: "Botón Reintentar", texto: "Reintentar", destino: "@reintentar" });
  if (cur.tipo === "resultados") {
    if (!caps.some((x) => x.tipo === "texto" && /\{puntos\}/.test(x.texto))) out.push({ m: "Falta mostrar el puntaje", c: "Un texto con {puntos} muestra cuánto juntó el jugador.", h: "texto", preset: { nombre: "Puntaje", texto: "Puntos: {puntos}", y: 120 } });
    falta(/siguiente/i, "Falta el botón Siguiente mundo", "Para seguir jugando.", { nombre: "Botón Siguiente", texto: "Siguiente", destino: "@siguiente" });
  }
  if (cur.tipo === "tienda" && !caps.some((x) => x.tipo === "texto" && /\{monedas\}/.test(x.texto)))
    out.push({ m: "Falta mostrar lo que tiene el jugador", c: "Un texto con {monedas} muestra lo que juntó para gastar.", h: "texto", preset: { nombre: "Monedero", texto: "Tienes {monedas}", y: 100 } });
  if (cur.tipo === "personajes") (P.personajes || []).forEach((p, i) =>
    falta(/^\0$/, `Falta el botón para elegir a ${p.nombre}`, "Al presionarlo, el jugador juega con ese personaje.", { nombre: "Botón " + p.nombre, texto: p.nombre, destino: `@personaje:${i}`, color: p.color }));
  if (cur.tipo === "dificultad") [["facil", "Fácil"], ["normal", "Normal"], ["dificil", "Difícil"]].forEach(([v, n]) =>
    falta(/^\0$/, `Falta el botón ${n}`, "Cambia la velocidad del juego.", { nombre: "Botón " + n, texto: n, destino: `@dificultad:${v}` }));
  if (cur.tipo === "inicio") {
    const flujo = tiene("dificultad")[0] || tiene("personajes")[0] || tiene("mundo")[0];
    if (!caps.some((c) => c.tipo === "boton" && /jugar/i.test(c.texto)))
      out.push({ m: "Falta el botón Jugar", c: "Es el botón más importante: lleva al juego.", h: "boton", preset: { nombre: "Botón Jugar", texto: "Jugar", destino: flujo ? flujo.id : "" } });
    for (const t of ["personajes", "tienda"]) for (const l of tiene(t))
      if (!apunta(l.id) && !(t === "personajes" && caps.some((c) => /jugar/i.test(c.texto || "") && c.destino === l.id)))
        out.push({ m: `Falta un botón para ir a «${l.nombre}»`, c: "Así el jugador llega a esa pantalla.", h: "boton", preset: { nombre: "Botón " + l.nombre, texto: t === "tienda" ? "Tienda" : "Personajes", destino: l.id } });
  } else if (!["pausa", "personajes", "dificultad"].includes(cur.tipo)) {
    const ini = ini0;
    if (ini && !apunta(ini.id)) out.push({ m: "Falta un botón para volver", c: `Para regresar a «${ini.nombre}».`, h: "boton", preset: { nombre: "Botón Volver", texto: "Volver", destino: ini.id } });
  }
  caps.filter((c) => c.tipo === "boton" && !c.destino).forEach((c) =>
    out.push({ m: `El botón «${c.texto}» no lleva a ninguna parte`, c: "Elige a qué pantalla va cuando lo presionan.", h: "destino", capa: c.id }));
  return out;
}

const DONDE = { camara: ["«Cámara»", "#camara"], "pieza-jugador": ["la ficha 🧒 Jugador, arriba del lienzo", "[data-pieza=jugador]"], "pieza-meta": ["la ficha 🏁 Meta, arriba del lienzo", "[data-pieza=meta]"], "pieza-moneda": ["la ficha ⭐, arriba del lienzo", "[data-pieza=moneda]"], "pieza-obstaculo": ["la ficha 🌵 Obstáculo, arriba del lienzo", "[data-pieza=obstaculo]"], fondo: ["+ Fondo", "[data-nueva=fondo]"], texto: ["+ Texto", "[data-nueva=texto]"], boton: ["+ Botón", "[data-nueva=boton]"], destino: ["«Al presionar ir a» en Propiedades", "[data-p=destino]"] };

function godito(cur) {
  document.getElementById("godito")?.remove(); document.getElementById("godito-btn")?.remove();
  const btn = document.createElement("button");
  btn.id = "godito-btn"; btn.textContent = "🦖 Godito"; btn.onclick = () => { gd.abierto = !gd.abierto; dibujar(); };
  document.querySelector("header").appendChild(btn);
  if (gd.luz) { const e = document.querySelector(gd.luz); if (e) { e.classList.add("luz"); e.scrollIntoView({ block: "center" }); } }
  if (!gd.abierto) return;
  const pend = pendientes(cur);
  let cuerpo;
  if (sel === "@personajes") cuerpo = `<p>Aquí eliges los personajes. ${P.personajes.length > 1 ? "Después pon un botón para cada uno en «Elección de personajes»." : "Si tu juego tiene varios, agrégalos con «+ Agregar personaje»."}</p>`;
  else if (!cur) cuerpo = "<p>Aún no hay pantallas. Agrega la primera con el asistente de la derecha.</p>";
  else if (TIPOS[cur.tipo].mundo && !pend.length) cuerpo = `<p>¡<b>${esc(cur.nombre)}</b> está lista para jugar! Pulsa <b>▶ Probar esta pista</b>. Idea: agrega un 👾 enemigo o una 🟫 plataforma.</p>`;
  else if (!pend.length) cuerpo = `<p>¡Esta pantalla está completa! Puedes mejorarla con imágenes o ir a la siguiente.</p>`;
  else cuerpo = pend.map((p, i) => `<div class="gd-item"><b>${p.m}</b><p>${p.c}</p>
      <button data-gd="mostrar" data-i="${i}">Sí, ¿dónde está?</button><button data-gd="hacer" data-i="${i}">Hazlo por mí</button></div>`).join("");
  const box = document.createElement("div");
  box.id = "godito";
  box.innerHTML = `<h4>🦖 Godito ${cur ? `<small>· ${esc(cur.nombre)}</small>` : ""}</h4>${gd.msg ? `<p class="gd-msg">${gd.msg}</p>` : ""}${cuerpo}`;
  document.getElementById("asistente").prepend(box);
  box.querySelectorAll("[data-gd]").forEach((b) => (b.onclick = () => {
    const p = pend[Number(b.dataset.i)];
    if (b.dataset.gd === "hacer") {
      gd.msg = "¡Listo! Lo agregué. Puedes moverlo y cambiarlo.";
      if (p.accion) { p.accion(); dibujar(); }
      else if (p.h === "destino") { capaSel = p.capa; gd.luz = DONDE.destino[1]; gd.msg = "Elige la pantalla en este selector (lo marqué)."; dibujar(); }
      else nuevaCapa(cur, p.h, "", p.preset);
    } else {
      if (p.h === "destino") capaSel = p.capa;
      gd.luz = DONDE[p.h][1];
      gd.msg = `Está en <b>${DONDE[p.h][0]}</b>. Lo marqué en rosado.`;
      dibujar();
    }
  }));
}

// Etapas del juego: el estudio marca cuál está lista y cuál sigue.
function etapas() {
  const ui = P.lienzos.filter((l) => !TIPOS[l.tipo].mundo), mu = P.lienzos.filter((l) => TIPOS[l.tipo].mundo);
  return [
    { id: "idea", n: "💡 Idea", ok: true },
    { id: "pantallas", n: "🖼 Pantallas", ok: ui.length > 0 && ui.every((l) => !pendientes(l).length), ir: () => ui[0] && (sel = ui[0].id) },
    { id: "personajes", n: "🧍 Personajes", ok: P.personajes.length > 0 && P.personajesVistos, ir: () => (sel = "@personajes") },
    { id: "mundos", n: "🌍 Mundos", ok: mu.length > 0 && mu.every((l) => !pendientes(l).length), ir: () => mu[0] && (sel = mu[0].id) },
    { id: "probar", n: "▶ Probar", ok: !!P.probado, ir: () => abrirProbar() },
    ...(P.avanzado ? [{ id: "exportar", n: "📦 Exportar a Godot", ok: !!P.exportado, ir: () => exportar() }] : []),
  ];
}

function exportar() {
  descargarGodot(P);
  P.exportado = true;
  gd.msg = "¡Listo! Descargué tu juego como proyecto Godot (.zip). Descomprímelo, ábrelo con Godot 4 (Importar → project.godot) y pulsa F5 para jugar.";
  dibujar();
}

function guardarLocal() { try { localStorage.setItem("atrapa-proyecto", JSON.stringify(P)); } catch (e) { /* sin espacio: se puede guardar el .json */ } }

function dibujar() {
  if (PR.on) return;
  const cur = P.lienzos.find((l) => l.id === sel);
  if (sel === "@personajes") P.personajesVistos = true;
  const { sin, faltan } = sugerencias();
  const et = etapas(), sig = et.find((e) => !e.ok);
  document.body.innerHTML = `
  <header><input id="titulo" value="${esc(P.titulo || "Mi juego")}" title="Nombre del juego">${P.avanzado ? `<span class="nota-h">${P.genero} · ${P.formato} · ${P.orientacion}</span>` : ""}
    <label class="modo"><input type="checkbox" id="avanzado" ${P.avanzado ? "checked" : ""}> Modo avanzado</label></header>
  <nav id="etapas">${et.map((e) => `<button data-etapa="${e.id}" class="${e.ok ? "ok" : ""} ${sig && sig.id === e.id ? "sig" : ""}">${e.ok ? "✓ " : ""}${e.n}</button>`).join("<span>›</span>")}</nav>
  <div id="estudio">
    <aside id="panel-lienzos">
      <div class="crear">
        <button id="crear-pista" class="crear-g">🌍<span>Crear nueva pista</span></button>
        <button id="crear-pantalla" class="crear-g ${eligePantalla ? "abierto" : ""}">🖼<span>Crear pantalla</span></button>
      </div>
      ${eligePantalla ? `<div class="elige-p">${Object.entries(TIPOS).filter(([, v]) => !v.mundo).map(([k, v]) => `<button data-nueva="${k}">${ICONO[k]} ${v.nombre}</button>`).join("")}</div>` : ""}
      <h3>Mi juego</h3>
      ${P.lienzos.map((l) => `<div class="lienzo-item ${l.id === sel ? "sel" : ""}" data-id="${l.id}">${ICONO[l.tipo]} ${esc(l.nombre)}</div>`).join("") || "<p class='nota'>Aún está vacío. Pulsa «Crear nueva pista».</p>"}
      ${P.avanzado ? `<select id="tipo-nuevo">${Object.entries(TIPOS).map(([k, v]) => `<option value="${k}">${v.nombre}</option>`).join("")}</select>
      <button id="btn-agregar" class="prim">+ Agregar lienzo</button>` : ""}
      <h3>Personajes</h3>
      <div class="lienzo-item ${sel === "@personajes" ? "sel" : ""}" id="item-personajes">🧍 Personajes (${P.personajes.length})</div>
      ${cur ? `<button id="btn-borrar-lienzo" class="sec peq">🗑 Borrar ${TIPOS[cur.tipo].mundo ? "esta pista" : "esta pantalla"}</button>` : ""}
    </aside>
    <section id="centro">
      ${centro(cur)}
    </section>
    <aside id="asistente">
      <h3>Ideas para tu juego</h3>
      ${sin ? `<div class="sug"><b>Cámara pendiente</b><p>${sin.nombre} aún no tiene cámara. Selecciónalo y elige una.</p><button data-ir="${sin.id}">Ir a ${sin.nombre}</button></div>` : ""}
      ${faltan.slice(0, 3).map((f, i) => `<div class="sug"><b>${i === 0 && !sin ? "Siguiente paso: " : ""}${f.nombre}</b><p>${f.porque}</p><button data-add="${f.tipo}" data-nombre="${f.nombre}">Agregar</button></div>`).join("")}
      ${!sin && !faltan.length ? `<div class="sug"><b>Siguiente paso: ${sig ? sig.n : "¡terminado!"}</b><p>${sig ? "Pulsa la etapa marcada arriba." : "¡Tu juego está listo! Pulsa ▶ Jugar mi juego para jugarlo de principio a fin."}</p></div>` : ""}
      <div class="acciones">
        <button id="btn-probar" class="prim grande-a">▶ Jugar mi juego</button>
        <button id="guardar" class="sec">💾 Guardar una copia</button>
        ${P.avanzado ? `<button id="btn-exportar" class="prim verde">📦 Exportar a Godot</button>` : ""}
      </div>
      ${P.avanzado ? `<p class="nota">Modo avanzado: el .zip es un proyecto Godot 4 normal. Ábrelo en el editor de Godot para usar todas sus herramientas (escenas, nodos, GDScript, física, animación, exportar a Android/PC/web).</p>` : ""}
    </aside>
  </div>`;
  document.querySelectorAll(".lienzo-item[data-id]").forEach((e) => (e.onclick = () => { sel = e.dataset.id; capaSel = null; dibujar(); }));
  document.getElementById("item-personajes").onclick = () => { sel = "@personajes"; dibujar(); };
  document.querySelectorAll("[data-ir]").forEach((e) => (e.onclick = () => { sel = e.dataset.ir; dibujar(); }));
  document.querySelectorAll("[data-add]").forEach((e) => (e.onclick = () => agregar(e.dataset.add, e.dataset.nombre)));
  document.querySelectorAll("[data-etapa]").forEach((e) => (e.onclick = () => { const x = et.find((y) => y.id === e.dataset.etapa); if (x.ir) { x.ir(); if (!PR.on) dibujar(); } }));
  const ag = document.getElementById("btn-agregar");
  if (ag) ag.onclick = () => agregar(document.getElementById("tipo-nuevo").value);
  document.getElementById("crear-pista").onclick = () => { eligePantalla = false; agregar("mundo", `Pista ${tiene("mundo").length + 1}`); };
  document.getElementById("crear-pantalla").onclick = () => { eligePantalla = !eligePantalla; dibujar(); };
  document.querySelectorAll("[data-nueva]").forEach((e) => (e.onclick = () => { eligePantalla = false; agregar(e.dataset.nueva); }));
  const borrar = document.getElementById("btn-borrar-lienzo");
  if (borrar) borrar.onclick = () => {
    P.lienzos = P.lienzos.filter((l) => l.id !== cur.id);
    P.lienzos.forEach((l) => (l.capas || []).forEach((c) => { if (c.destino === cur.id) c.destino = ""; }));
    sel = P.lienzos[0]?.id || null; dibujar();
  };
  document.getElementById("titulo").onchange = (e) => { P.titulo = e.target.value || "Mi juego"; dibujar(); };
  document.getElementById("avanzado").onchange = (e) => { P.avanzado = e.target.checked; dibujar(); };
  document.getElementById("btn-probar").onclick = () => abrirProbar();
  const ex = document.getElementById("btn-exportar");
  if (ex) ex.onclick = exportar;
  const nom = document.getElementById("nombre-lienzo");
  if (nom) nom.onchange = () => { cur.nombre = nom.value || cur.nombre; dibujar(); };
  const cam = document.getElementById("camara");
  if (cam) cam.onchange = () => { cur.camara = cam.value; dibujar(); };
  enganchar(cur);
  document.getElementById("guardar").onclick = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(P, null, 2)], { type: "application/json" }));
    a.download = `${(P.titulo || "mi juego").replace(/[\\/:*?"<>|]/g, "")}.json`;
    a.click();
  };
  godito(cur);
  guardarLocal();
  window.__proyecto = P;
}

function abrirEstudio(proy) {
  P = { titulo: "Mi juego", lienzos: [], ...proy };
  if (!P.personajes) P.personajes = personajesIniciales(P);
  // al abrir un proyecto guardado, los ids nuevos siguen después de los existentes
  JSON.stringify(P).replace(/"[lc](\d+)"/g, (_, n) => { seq = Math.max(seq, +n); return ""; });
  sel = P.lienzos[0]?.id || null;
  const st = document.createElement("style");
  st.textContent = `
  #estudio{display:grid;grid-template-columns:230px 1fr 290px;gap:0;flex:1;min-height:0}
  #estudio aside,#estudio section{padding:16px;overflow:auto}
  #panel-lienzos{background:#fff;border-right:1px solid #eee}
  #asistente{background:#fff;border-left:1px solid #eee}
  .lienzo-item{padding:10px 12px;border-radius:10px;cursor:pointer;margin:6px 0;background:#fff7e6}
  .lienzo-item.sel{background:#ff8a3d;color:#fff;font-weight:700}
  .lienzo-item{font-size:17px}
  .crear{display:grid;gap:10px;margin-bottom:8px}
  .crear-g{display:flex;align-items:center;gap:10px;font-size:30px;padding:12px 14px;border-radius:16px;background:#3aa86b;color:#fff;box-shadow:0 4px 0 #2b7d4f;text-align:left}
  .crear-g span{font-size:17px;font-weight:700}.crear-g:active{transform:translateY(3px);box-shadow:0 1px 0 #2b7d4f}
  #crear-pantalla{background:#4a90e2;box-shadow:0 4px 0 #2f6db5}#crear-pantalla.abierto{outline:3px solid #2f6db5}
  .elige-p{display:grid;gap:6px;margin:4px 0 10px}.elige-p button{text-align:left;font-size:15px;padding:9px 10px;background:#eaf2fd;border-radius:10px}
  .grande-a{font-size:20px;padding:14px}
  #panel-lienzos select,#centro select{width:100%;padding:8px;font-size:15px;margin:8px 0}
  #nombre-lienzo{font-size:24px;font-weight:700;border:0;border-bottom:3px solid #ffd2ad;background:transparent;width:100%}
  .lienzo-vacio{margin-top:20px;border:3px dashed #ffd2ad;border-radius:14px;padding:60px 20px;text-align:center;color:#888}
  .sug{background:#fff7e6;border:2px solid #ffd2ad;border-radius:12px;padding:12px;margin:10px 0}
  .sug p{margin:6px 0;font-size:14px}.nota{color:#777;font-size:14px}
  .herr button{padding:8px 14px;font-size:15px;margin:0 6px 8px 0;background:#ffe9d6}
  .editor{display:flex;gap:16px;align-items:flex-start;flex-wrap:wrap}
  #lienzo{position:relative;overflow:hidden;background:#fff;border:3px solid #ffd2ad;border-radius:8px;flex:none}
  .capa{position:absolute;display:flex;align-items:center;justify-content:center;cursor:move;user-select:none;touch-action:none;box-sizing:border-box;overflow:hidden}
  .capa img{width:100%;height:100%;object-fit:contain;pointer-events:none}
  .capa.selc{outline:2px dashed #ff8a3d}.capa.bloq{cursor:not-allowed}
  .cols{min-width:220px;flex:1}.cols h4{margin:8px 0}
  .fila{display:flex;gap:4px;align-items:center;padding:4px 6px;border-radius:8px;background:#fff7e6;margin:4px 0}
  .fila.sel{background:#ffe0c2}.fila .nom{flex:1;cursor:pointer}.fila button{padding:2px 8px;font-size:14px;background:#fff}
  .cols label{display:block;font-size:13px;margin:6px 0}.cols input:not([type=color]),.cols select{width:100%;padding:5px}
  .xy{display:grid;grid-template-columns:1fr 1fr;gap:6px}
  #godito-btn{border-radius:30px;background:#3aa86b;color:#fff;font-size:16px;padding:8px 18px}
  #godito{background:#fff;border:3px solid #3aa86b;border-radius:16px;padding:10px 12px;margin-bottom:14px}
  #godito h4{margin:0 0 8px;color:#2b7d4f}#godito small{color:#777;font-weight:400}
  .gd-item{background:#eaf8f0;border-radius:10px;padding:8px 10px;margin:8px 0}.gd-item p{margin:4px 0;font-size:14px}
  .gd-item button{font-size:13px;padding:6px 10px;margin:2px 4px 0 0;background:#3aa86b;color:#fff}.gd-msg{background:#fff3b0;border-radius:8px;padding:6px 8px;font-size:14px}
  .luz{outline:4px solid #ff2d7a !important;outline-offset:2px;animation:pulso 1s infinite}
  @keyframes pulso{50%{outline-color:#ffd0e2}}
  .sug button{font-size:15px;padding:8px 16px;background:#ff8a3d;color:#fff}
  header{gap:14px}#titulo{font-size:22px;font-weight:700;background:transparent;border:0;border-bottom:2px dashed #ffd2ad;color:#fff;min-width:0;flex:1;max-width:340px}
  .nota-h{opacity:.85;flex:1}.modo{font-size:14px;display:flex;gap:6px;align-items:center;cursor:pointer}
  #etapas{display:flex;flex-wrap:wrap;gap:4px;align-items:center;padding:8px 16px;background:#fff;border-bottom:1px solid #eee}
  #etapas button{padding:7px 12px;font-size:14px;background:#f2f2f2;border-radius:20px}#etapas span{color:#bbb}
  #etapas button.ok{background:#d9f3e4;color:#22663f}#etapas button.sig{background:#ff8a3d;color:#fff;box-shadow:0 0 0 3px #ffd2ad}
  .acciones{display:flex;flex-direction:column;gap:8px;margin-top:16px}.acciones button{font-size:15px;padding:10px}
  .verde{background:#3aa86b !important}.peq{font-size:13px;padding:6px 10px;margin-top:14px}
  details summary{cursor:pointer;font-size:13px;color:#777;margin-top:8px}code{background:#f3f0ea;padding:1px 4px;border-radius:4px}
  ${CSS_MUNDOS}${CSS_PROBAR}${CSS_PISTA}`;
  document.head.appendChild(st);
  dibujar();
}
