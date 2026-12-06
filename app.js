// Atrapa Juegos Studio - Tarea 1: asistente inicial + "lo que entendí" + proyecto.json
const VERSION_APP = "1.0.0"; // súbela al publicar y también en version.json
const URL_VERSION = "https://raw.githubusercontent.com/fdoahch-glitch/atrapa-juegos/main/version.json";
const NUMEROS = { un:1, uno:1, una:1, dos:2, tres:3, cuatro:4, cinco:5, seis:6, siete:7, ocho:8, nueve:9, diez:10 };

const PASOS = [
  { id: "genero", titulo: "¿Qué videojuego quieres crear?", opciones: [
    ["carreras","🏎 Carreras"],["plataformas","🦘 Saltar plataformas"],["aventura","🗺 Aventuras"],["mundo_abierto","🌎 Mundo abierto"],
    ["supervivencia","🏕 Supervivencia"],["rpg","🧙 Héroes y misiones"],["terror","👻 Miedo"],["accion","💥 Acción"],
    ["simulacion","🏗 Construir y cuidar"],["educativo","📚 Aprender jugando"],["cartas","🃏 Cartas"],["otro","✨ Otro"] ] },
  { id: "formato", titulo: "¿Cómo se ve tu juego?", opciones: [
    ["2d","🖼 Plano","Como un dibujo: corres de lado y saltas"],["2.5d","🛣 Pista con carriles","Corres hacia adelante y cambias de carril"],["3d","🧊 Mundo 3D","Te mueves por todos lados"] ] },
  { id: "dispositivo", titulo: "¿Dónde vas a jugar?", opciones: [
    ["movil","📱 Teléfono"],["pc","💻 Computador"],["ambos","📱💻 Los dos"] ] },
  { id: "orientacion", titulo: "¿Cómo tomas la pantalla?", opciones: [
    ["vertical","▯ De pie"],["horizontal","▭ Acostada"],["adaptable","🔄 Como sea"] ] },
  { id: "idea", titulo: "Cuéntame tu idea", tipo: "texto" },
  { id: "entendi", titulo: "Esto es lo que entendí", tipo: "resumen" },
];

const estado = { paso: 0, respuestas: {}, idea: "", entendido: [] };

// Interpretación local simple (sin IA externa). Devuelve una lista editable.
function interpretar(texto) {
  const t = texto.toLowerCase();
  const out = [];
  const cuenta = (re) => {
    const m = t.match(re);
    if (!m) return null;
    const n = NUMEROS[m[1]] ?? parseInt(m[1], 10);
    return Number.isFinite(n) ? n : null;
  };
  const mundos = cuenta(/(\d+|un|uno|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)\s+mundos?/);
  if (mundos) out.push({ clave: "mundos", texto: `${mundos} mundos`, valor: mundos });
  const esp = cuenta(/(\d+|un|uno|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)\s+(?:especies|personajes|dinosaurios)/);
  if (esp) out.push({ clave: "personajes", texto: `${esp} personajes o especies`, valor: esp });
  if (/subway|carril/.test(t)) out.push({ clave: "carriles", texto: "3 carriles", valor: 3 });
  if (/salt|obst[aá]culo|esquiv/.test(t)) out.push({ clave: "obstaculos", texto: "Obstáculos para saltar o esquivar" });
  if (/recolect|huevo|moneda|colecci/.test(t)) out.push({ clave: "coleccionables", texto: "Objetos coleccionables" });
  if (/persigu|persiga|persecuci/.test(t)) out.push({ clave: "perseguidor", texto: "Enemigo perseguidor" });
  if (/vida|choc/.test(t)) out.push({ clave: "vidas", texto: "Sistema de vidas" });
  if (/tienda/.test(t)) out.push({ clave: "tienda", texto: "Tienda" });
  if (/personaje|ni[ñn]o|ni[ñn]a|h[eé]roe/.test(t)) out.push({ clave: "creador_personaje", texto: "Creador de personaje" });
  if (/dificultad/.test(t)) out.push({ clave: "dificultad", texto: "Selección de dificultad" });
  return out;
}

const $ = (s) => document.querySelector(s);
const main = $("#paso");

function barra() {
  $("#progreso").innerHTML = PASOS.map((_, i) => `<span class="${i <= estado.paso ? "on" : ""}"></span>`).join("");
}

function render() {
  const p = PASOS[estado.paso];
  barra();
  $("#atras").disabled = estado.paso === 0;
  $("#sigue").textContent = estado.paso === PASOS.length - 1 ? "¡Empezar a crear! →" : "Siguiente →";
  main.innerHTML = `<h2>${p.titulo}</h2>`;
  if (estado.paso === 0) main.appendChild(abrirGuardado());

  if (p.opciones) {
    const cont = document.createElement("div");
    cont.className = "opciones";
    p.opciones.forEach(([val, nombre, ayuda]) => {
      const b = document.createElement("button");
      b.className = "op" + (estado.respuestas[p.id] === val ? " sel" : "");
      b.dataset.valor = val;
      b.innerHTML = nombre + (ayuda ? `<small>${ayuda}</small>` : "");
      b.onclick = () => { estado.respuestas[p.id] = val; // Compara la versión de este programa con la publicada en GitHub.
function buscarActualizacion(nota) {
  nota.textContent = "Buscando…";
  fetch(URL_VERSION + "?t=" + Date.now()).then((r) => r.json()).then((v) => {
    const a = String(v.version).split(".").map(Number), b = VERSION_APP.split(".").map(Number);
    const i = a.findIndex((x, k) => x !== (b[k] || 0));
    const nueva = i >= 0 && a[i] > (b[i] || 0);
    nota.innerHTML = nueva
      ? `¡Hay una versión nueva (${v.version})! Cierra el programa y haz doble clic en <b>Actualizar.bat</b> en la carpeta de Atrapa Juegos.`
      : `Ya tienes la última versión (${VERSION_APP}).`;
  }).catch(() => { nota.textContent = "No pude revisar. ¿Hay internet?"; });
}

render(); };
      cont.appendChild(b);
    });
    main.appendChild(cont);
  } else if (p.tipo === "texto") {
    const ta = document.createElement("textarea");
    ta.id = "idea";
    ta.placeholder = "Describe tu videojuego con tus palabras: personajes, mundos, qué se hace, qué pasa si pierdes...";
    ta.value = estado.idea;
    ta.oninput = () => { estado.idea = ta.value; validar(); };
    main.appendChild(ta);
  } else if (p.tipo === "resumen") {
    if (!estado.entendido.length) estado.entendido = interpretar(estado.idea);
    const ul = document.createElement("ul");
    ul.className = "lista";
    ul.id = "entendido";
    estado.entendido.forEach((e, i) => {
      const li = document.createElement("li");
      li.innerHTML = `<input type="checkbox" checked><input type="text" value="${e.texto.replace(/"/g, "&quot;")}">`;
      li.querySelector("input[type=text]").oninput = (ev) => { estado.entendido[i].texto = ev.target.value; };
      li.querySelector("input[type=checkbox]").onchange = (ev) => { estado.entendido[i].activo = ev.target.checked; };
      ul.appendChild(li);
    });
    if (!estado.entendido.length) ul.innerHTML = "<li>No detecté elementos todavía. Puedes agregarlos después.</li>";
    main.appendChild(ul);
  }
  validar();
}

function validar() {
  const p = PASOS[estado.paso];
  let ok = true;
  if (p.opciones) ok = !!estado.respuestas[p.id];
  if (p.tipo === "texto") ok = estado.idea.trim().length >= 10;
  $("#sigue").disabled = !ok;
}

function proyecto() {
  return {
    version: 1,
    motor: "godot4",
    genero: estado.respuestas.genero,
    formato: estado.respuestas.formato,
    dispositivo: estado.respuestas.dispositivo,
    orientacion: estado.respuestas.orientacion,
    idea: estado.idea.trim(),
    elementos: estado.entendido.filter((e) => e.activo !== false),
  };
}

$("#atras").onclick = () => {
  if (estado.paso > 0) { estado.paso--; if (PASOS[estado.paso].tipo === "texto") estado.entendido = []; // Compara la versión de este programa con la publicada en GitHub.
function buscarActualizacion(nota) {
  nota.textContent = "Buscando…";
  fetch(URL_VERSION + "?t=" + Date.now()).then((r) => r.json()).then((v) => {
    const a = String(v.version).split(".").map(Number), b = VERSION_APP.split(".").map(Number);
    const i = a.findIndex((x, k) => x !== (b[k] || 0));
    const nueva = i >= 0 && a[i] > (b[i] || 0);
    nota.innerHTML = nueva
      ? `¡Hay una versión nueva (${v.version})! Cierra el programa y haz doble clic en <b>Actualizar.bat</b> en la carpeta de Atrapa Juegos.`
      : `Ya tienes la última versión (${VERSION_APP}).`;
  }).catch(() => { nota.textContent = "No pude revisar. ¿Hay internet?"; });
}

render(); }
};
$("#sigue").onclick = () => {
  if (estado.paso < PASOS.length - 1) { estado.paso++; // Compara la versión de este programa con la publicada en GitHub.
function buscarActualizacion(nota) {
  nota.textContent = "Buscando…";
  fetch(URL_VERSION + "?t=" + Date.now()).then((r) => r.json()).then((v) => {
    const a = String(v.version).split(".").map(Number), b = VERSION_APP.split(".").map(Number);
    const i = a.findIndex((x, k) => x !== (b[k] || 0));
    const nueva = i >= 0 && a[i] > (b[i] || 0);
    nota.innerHTML = nueva
      ? `¡Hay una versión nueva (${v.version})! Cierra el programa y haz doble clic en <b>Actualizar.bat</b> en la carpeta de Atrapa Juegos.`
      : `Ya tienes la última versión (${VERSION_APP}).`;
  }).catch(() => { nota.textContent = "No pude revisar. ¿Hay internet?"; });
}

render(); return; }
  window.__proyecto = proyecto();
  abrirEstudio(window.__proyecto);
};

// Continuar un proyecto guardado (en este navegador o en un proyecto.json).
function abrirGuardado() {
  const d = document.createElement("div");
  d.className = "guardado";
  let previo = null;
  try { previo = JSON.parse(localStorage.getItem("atrapa-proyecto") || "null"); } catch (e) { previo = null; }
  d.innerHTML = `${previo ? `<button id="continuar" class="prim">Continuar «${String(previo.titulo || "mi juego").replace(/</g, "&lt;")}»</button>` : ""}
    <button id="abrir-json" class="sec">📂 Abrir una copia guardada</button><input type="file" id="archivo-json" accept=".json,application/json" hidden>
    <button id="buscar-act" class="sec">🔄 Buscar actualización</button>
    <span class="nota" id="nota-act"></span>
    <span class="nota">o empieza un juego nuevo respondiendo las preguntas:</span>`;
  d.querySelector("#buscar-act").onclick = () => buscarActualizacion(d.querySelector("#nota-act"));
  const abrir = (proy) => { document.body.innerHTML = ""; abrirEstudio(proy); };
  if (previo) d.querySelector("#continuar").onclick = () => abrir(previo);
  const inp = d.querySelector("#archivo-json");
  d.querySelector("#abrir-json").onclick = () => inp.click();
  inp.onchange = () => {
    const f = inp.files[0]; if (!f) return;
    f.text().then((t) => { try { abrir(JSON.parse(t)); } catch (e) { d.querySelector(".nota").textContent = "Ese archivo no es un proyecto válido."; } });
  };
  return d;
}

// Compara la versión de este programa con la publicada en GitHub.
function buscarActualizacion(nota) {
  nota.textContent = "Buscando…";
  fetch(URL_VERSION + "?t=" + Date.now()).then((r) => r.json()).then((v) => {
    const a = String(v.version).split(".").map(Number), b = VERSION_APP.split(".").map(Number);
    const i = a.findIndex((x, k) => x !== (b[k] || 0));
    const nueva = i >= 0 && a[i] > (b[i] || 0);
    nota.innerHTML = nueva
      ? `¡Hay una versión nueva (${v.version})! Cierra el programa y haz doble clic en <b>Actualizar.bat</b> en la carpeta de Atrapa Juegos.`
      : `Ya tienes la última versión (${VERSION_APP}).`;
  }).catch(() => { nota.textContent = "No pude revisar. ¿Hay internet?"; });
}

render();
