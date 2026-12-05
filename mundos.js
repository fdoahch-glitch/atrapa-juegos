// Editor sencillo de mundos y de personajes.
const PALETA = ["#ff8a3d", "#3aa86b", "#4a7bd8", "#c34fd1", "#e2c12b", "#e0475b", "#2bb3c0", "#8a5a3c"];
const CIELOS = [["#9fd8ff", "#5aa64a"], ["#ffd9a0", "#c99a5b"], ["#bfe8e0", "#3f8f7a"], ["#2b2d52", "#4b4f7a"], ["#e8f4ff", "#ffffff"]];

const BASE = {
  "2d":   { velocidad: 320, longitud: 5000, obstaculos: 12, coleccionables: 20, u: "px" },
  "2.5d": { velocidad: 12,  longitud: 400,  obstaculos: 25, coleccionables: 40, u: "m" },
  "3d":   { velocidad: 7,   longitud: 60,   obstaculos: 10, coleccionables: 15, u: "m" },
};

// Valores por defecto de un mundo según la idea del juego.
function ajustesMundo(P, l) {
  const b = BASE[P.formato] || BASE["2d"];
  const i = Math.max(0, P.lienzos.filter((x) => TIPOS[x.tipo].mundo).indexOf(l));
  const el = (k) => (P.elementos || []).find((e) => e.clave === k);
  const [cielo, suelo] = CIELOS[i % CIELOS.length];
  return {
    velocidad: Math.round(b.velocidad * (1 + i * 0.1) * 10) / 10,
    longitud: b.longitud,
    obstaculos: Math.round(b.obstaculos * (1 + i * 0.2)),
    coleccionables: b.coleccionables,
    nombreColeccionable: /huevo/i.test(P.idea || "") ? "Huevos" : /estrella/i.test(P.idea || "") ? "Estrellas" : "Monedas",
    vidas: el("vidas") ? 3 : 1,
    perseguidor: !!el("perseguidor"),
    correrSolo: P.formato === "2.5d" || P.genero === "carreras",
    cielo, suelo, colorObstaculo: "#d94040", colorColeccionable: "#ffd23a",
  };
}
const ajustes = (l) => ({ ...ajustesMundo(P, l), ...(l.ajustes || {}) });

function personajesIniciales(proy) {
  const e = (proy.elementos || []).find((x) => x.clave === "personajes");
  const n = Math.min(e ? e.valor : 1, 8);
  return Array.from({ length: n }, (_, i) => ({ nombre: n === 1 ? "Jugador" : `Personaje ${i + 1}`, color: PALETA[i % PALETA.length] }));
}

function editorMundo(cur) {
  const a = ajustes(cur), b = BASE[P.formato] || BASE["2d"], av = P.avanzado;
  const rango = (k, txt, min, max, paso, izq, der) => `<label class="rango">${txt}
      <span><small>${izq}</small><input type="range" data-m="${k}" min="${min}" max="${max}" step="${paso}" value="${a[k]}"><small>${der}</small></span>
      ${av ? `<input type="number" data-m="${k}" value="${a[k]}" class="num">` : ""}</label>`;
  const color = (k, txt) => `<label class="col">${txt}<input type="color" data-m="${k}" value="${a[k]}"></label>`;
  const check = (k, txt, ayuda) => `<label class="chk"><input type="checkbox" data-m="${k}" ${a[k] ? "checked" : ""}> ${txt} <small>${ayuda}</small></label>`;
  return `<div class="mundo-ed">
    <label>¿Qué cámara usará este mundo?
      <select id="camara"><option value="">Elegir…</option>${CAMARAS[P.formato].map((c) => `<option ${cur.camara === c ? "selected" : ""}>${c}</option>`).join("")}</select></label>
    <div class="vista-mundo" style="background:linear-gradient(${a.cielo} 62%, ${a.suelo} 62%)">
      <span class="vm-jug" style="background:${(P.personajes[0] || {}).color || "#ff8a3d"}"></span>
      ${Array.from({ length: Math.min(a.obstaculos, 8) }, (_, i) => `<span class="vm-obs" style="left:${22 + i * 9}%;background:${a.colorObstaculo}"></span>`).join("")}
      ${Array.from({ length: Math.min(a.coleccionables, 10) }, (_, i) => `<span class="vm-col" style="left:${18 + i * 8}%;top:${38 + (i % 3) * 7}%;background:${a.colorColeccionable}"></span>`).join("")}
      <span class="vm-meta">🏁</span>
    </div>
    <button id="probar-mundo" class="prim">▶ Probar este mundo</button>
    <div class="mundo-cols">
      <fieldset><legend>Cómo se juega</legend>
        ${rango("velocidad", "Velocidad", +(b.velocidad * 0.4).toFixed(1), +(b.velocidad * 2.5).toFixed(1), b.u === "px" ? 10 : 0.5, "🐢", "🐇")}
        ${rango("longitud", P.formato === "3d" ? "Tamaño del terreno" : "Distancia hasta la meta", Math.round(b.longitud * 0.3), Math.round(b.longitud * 4), Math.round(b.longitud / 20), "corto", "largo")}
        ${rango("vidas", "Vidas", 1, 9, 1, "1", "9")}
        ${check("correrSolo", "Corre solo", "el personaje avanza sin parar")}
        ${P.formato !== "2d" ? check("perseguidor", "Perseguidor", "un enemigo te sigue") : ""}
      </fieldset>
      <fieldset><legend>Qué hay en el camino</legend>
        ${rango("obstaculos", "Obstáculos", 0, Math.round(b.obstaculos * 4), 1, "pocos", "muchos")}
        ${rango("coleccionables", "Objetos para recoger", 0, Math.round(b.coleccionables * 4), 1, "pocos", "muchos")}
        <label>¿Cómo se llaman los objetos?<input data-m="nombreColeccionable" value="${esc(a.nombreColeccionable)}"></label>
      </fieldset>
      <fieldset><legend>Colores</legend>
        ${color("cielo", "Cielo")}${color("suelo", "Suelo")}${color("colorObstaculo", "Obstáculos")}${color("colorColeccionable", "Objetos")}
      </fieldset>
    </div>
    ${av ? `<p class="nota">En Godot este mundo será <code>${GD.SCRIPT_MUNDO[P.formato][1]}</code> con el script <code>${GD.SCRIPT_MUNDO[P.formato][0]}</code>. Todos estos valores aparecen en el Inspector.</p>` : ""}
  </div>`;
}

function engancharMundo(cur) {
  document.querySelectorAll("[data-m]").forEach((el) => {
    const k = el.dataset.m;
    const leer = () => (el.type === "checkbox" ? el.checked : el.type === "range" || el.type === "number" ? Number(el.value) : el.value);
    el.oninput = el.type === "range" ? () => { const n = el.parentElement.parentElement.querySelector(".num"); if (n) n.value = el.value; } : null;
    el.onchange = () => { cur.ajustes = { ...(cur.ajustes || {}), [k]: leer() }; dibujar(); };
  });
  const pm = document.getElementById("probar-mundo");
  if (pm) pm.onclick = () => abrirProbar(cur.id);
}

function editorPersonajes() {
  return `<h2>🧍 Personajes</h2>
    <p class="nota">Los personajes con los que se puede jugar. En la pantalla «Elección de personajes» cada uno tendrá su botón.</p>
    <div id="lista-pers">${P.personajes.map((p, i) => `<div class="pers">
      <span class="pers-fig" style="background:${p.color}"></span>
      <input data-pi="${i}" data-pk="nombre" value="${esc(p.nombre)}">
      <input type="color" data-pi="${i}" data-pk="color" value="${p.color}">
      <button data-pborrar="${i}" title="Borrar" ${P.personajes.length < 2 ? "disabled" : ""}>✕</button></div>`).join("")}</div>
    <button id="pers-nuevo" class="prim">+ Agregar personaje</button>
    ${P.avanzado ? `<p class="nota">En Godot están en <code>scripts/juego.gd</code> (lista PERSONAJES). Para usar un modelo o sprite propio, reemplaza la figura del jugador en el script del mundo.</p>` : ""}`;
}

function engancharPersonajes() {
  document.querySelectorAll("[data-pi]").forEach((el) => (el.onchange = () => { P.personajes[+el.dataset.pi][el.dataset.pk] = el.value || P.personajes[+el.dataset.pi][el.dataset.pk]; dibujar(); }));
  document.querySelectorAll("[data-pborrar]").forEach((b) => (b.onclick = () => { P.personajes.splice(+b.dataset.pborrar, 1); dibujar(); }));
  document.getElementById("pers-nuevo").onclick = () => {
    const n = P.personajes.length;
    P.personajes.push({ nombre: `Personaje ${n + 1}`, color: PALETA[n % PALETA.length] });
    dibujar();
  };
}

const CSS_MUNDOS = `
  .mundo-ed label{display:block;margin:8px 0}
  .vista-mundo{position:relative;height:150px;border-radius:12px;margin:10px 0;overflow:hidden;border:3px solid #ffd2ad}
  .vista-mundo span{position:absolute}
  .vm-jug{left:6%;bottom:30%;width:18px;height:28px;border-radius:6px}
  .vm-obs{bottom:38%;width:16px;height:16px;border-radius:3px}
  .vm-col{width:10px;height:10px;border-radius:50%}
  .vm-meta{right:4%;bottom:36%;font-size:28px}
  .mundo-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px;margin-top:10px}
  fieldset{border:2px solid #ffd2ad;border-radius:12px;background:#fff}legend{font-weight:700;padding:0 6px}
  .rango span{display:flex;align-items:center;gap:6px}.rango input[type=range]{flex:1}.rango small,.chk small{color:#888}
  .rango .num{width:100%;margin-top:4px;padding:4px}
  .mundo-ed input:not([type]){width:100%;padding:6px;font-size:15px}
  .col{display:inline-flex !important;flex-direction:column;align-items:center;margin-right:12px !important;font-size:13px}
  .pers{display:flex;gap:8px;align-items:center;background:#fff;border:2px solid #ffd2ad;border-radius:12px;padding:8px;margin:8px 0}
  .pers-fig{width:28px;height:40px;border-radius:8px;flex:none}.pers input:not([type=color]){flex:1;font-size:16px;padding:6px}
  .pers button{background:#eee;padding:6px 10px}`;
