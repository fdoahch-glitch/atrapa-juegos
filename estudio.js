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
  "2.5d": ["Lateral que sigue al jugador", "Carriles desde atrás", "Isométrica"],
  "3d":   ["Tercera persona", "Primera persona", "Desde arriba"],
};

let P = null;      // proyecto
let sel = null;    // id de lienzo seleccionado
let seq = 0;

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
  if (TIPOS[tipo].mundo) l.camara = "";
  P.lienzos.push(l);
  sel = l.id;
  dibujar();
}

function dibujar() {
  const cur = P.lienzos.find((l) => l.id === sel);
  const { sin, faltan } = sugerencias();
  document.body.innerHTML = `
  <header><h1>Atrapa Juegos Studio</h1><span>${P.genero} · ${P.formato} · ${P.orientacion}</span></header>
  <div id="estudio">
    <aside id="panel-lienzos">
      <h3>Lienzos</h3>
      ${P.lienzos.map((l) => `<div class="lienzo-item ${l.id === sel ? "sel" : ""}" data-id="${l.id}">${l.nombre}</div>`).join("") || "<p class='nota'>Aún no hay lienzos.</p>"}
      <select id="tipo-nuevo">${Object.entries(TIPOS).map(([k, v]) => `<option value="${k}">${v.nombre}</option>`).join("")}</select>
      <button id="btn-agregar" class="prim">+ Agregar lienzo</button>
    </aside>
    <section id="centro">
      ${cur ? `
        <input id="nombre-lienzo" value="${cur.nombre.replace(/"/g, "&quot;")}">
        <p class="nota">Tipo: ${TIPOS[cur.tipo].nombre}</p>
        ${TIPOS[cur.tipo].mundo ? `<label>¿Qué cámara usará este mundo?
          <select id="camara"><option value="">Elegir…</option>${CAMARAS[P.formato].map((c) => `<option ${cur.camara === c ? "selected" : ""}>${c}</option>`).join("")}</select></label>` : ""}
        <div class="lienzo-vacio">Aquí irán las capas: fondo, personajes, botones (siguiente tarea).</div>`
      : `<div class="lienzo-vacio">Elige o agrega un lienzo para empezar.</div>`}
    </section>
    <aside id="asistente">
      <h3>Asistente</h3>
      ${sin ? `<div class="sug"><b>Cámara pendiente</b><p>${sin.nombre} aún no tiene cámara. Selecciónalo y elige una.</p><button data-ir="${sin.id}">Ir a ${sin.nombre}</button></div>` : ""}
      ${faltan.slice(0, 3).map((f, i) => `<div class="sug"><b>${i === 0 && !sin ? "Siguiente paso: " : ""}${f.nombre}</b><p>${f.porque}</p><button data-add="${f.tipo}" data-nombre="${f.nombre}">Agregar</button></div>`).join("")}
      ${!sin && !faltan.length ? "<p>Todo lo básico está listo. Siguiente: las capas de cada lienzo.</p>" : ""}
      <button id="guardar" class="sec">Guardar proyecto.json</button>
    </aside>
  </div>`;
  document.querySelectorAll(".lienzo-item").forEach((e) => (e.onclick = () => { sel = e.dataset.id; dibujar(); }));
  document.querySelectorAll("[data-ir]").forEach((e) => (e.onclick = () => { sel = e.dataset.ir; dibujar(); }));
  document.querySelectorAll("[data-add]").forEach((e) => (e.onclick = () => agregar(e.dataset.add, e.dataset.nombre)));
  document.getElementById("btn-agregar").onclick = () => agregar(document.getElementById("tipo-nuevo").value);
  const nom = document.getElementById("nombre-lienzo");
  if (nom) nom.onchange = () => { cur.nombre = nom.value || cur.nombre; dibujar(); };
  const cam = document.getElementById("camara");
  if (cam) cam.onchange = () => { cur.camara = cam.value; dibujar(); };
  document.getElementById("guardar").onclick = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(P, null, 2)], { type: "application/json" }));
    a.download = "proyecto.json";
    a.click();
  };
  window.__proyecto = P;
}

function abrirEstudio(proy) {
  P = { ...proy, lienzos: [] };
  const st = document.createElement("style");
  st.textContent = `
  #estudio{display:grid;grid-template-columns:230px 1fr 290px;gap:0;flex:1;min-height:0}
  #estudio aside,#estudio section{padding:16px;overflow:auto}
  #panel-lienzos{background:#fff;border-right:1px solid #eee}
  #asistente{background:#fff;border-left:1px solid #eee}
  .lienzo-item{padding:10px 12px;border-radius:10px;cursor:pointer;margin:6px 0;background:#fff7e6}
  .lienzo-item.sel{background:#ff8a3d;color:#fff;font-weight:700}
  #panel-lienzos select,#centro select{width:100%;padding:8px;font-size:15px;margin:8px 0}
  #nombre-lienzo{font-size:24px;font-weight:700;border:0;border-bottom:3px solid #ffd2ad;background:transparent;width:100%}
  .lienzo-vacio{margin-top:20px;border:3px dashed #ffd2ad;border-radius:14px;padding:60px 20px;text-align:center;color:#888}
  .sug{background:#fff7e6;border:2px solid #ffd2ad;border-radius:12px;padding:12px;margin:10px 0}
  .sug p{margin:6px 0;font-size:14px}.nota{color:#777;font-size:14px}
  .sug button{font-size:15px;padding:8px 16px;background:#ff8a3d;color:#fff}`;
  document.head.appendChild(st);
  dibujar();
}
