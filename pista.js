// Lienzo de pista: arrastras y sueltas jugador, monedas, obstáculos, plataformas, enemigos y meta.
// Probar juega exactamente lo que dibujas aquí (l.piezas).

const TIPOS_PIEZA = {
  jugador:    { n: "Jugador",    e: "🧒", modos: ["lateral", "arriba"], unico: true },
  moneda:     { n: "Moneda",     e: "⭐", modos: ["lateral", "carriles", "arriba"] },
  obstaculo:  { n: "Obstáculo",  e: "🌵", modos: ["lateral", "carriles", "arriba"] },
  plataforma: { n: "Plataforma", e: "🟫", modos: ["lateral"] },
  enemigo:    { n: "Enemigo",    e: "👾", modos: ["lateral", "carriles", "arriba"] },
  meta:       { n: "Meta",       e: "🏁", modos: ["lateral", "carriles", "arriba"], unico: true },
};

const modoMundo = (l) => (P.formato === "2.5d" ? "carriles" : P.formato === "3d" || l.camara === "Vista desde arriba" ? "arriba" : "lateral");
const altoJuego = () => (P.orientacion === "vertical" ? 1280 : 720);
const ladoArena = (a) => (P.formato === "3d" ? a.longitud : a.longitud / 2 / 40);

// Geometría del lienzo según el tipo de mundo: unidades del juego <-> píxeles del lienzo.
function geoPista(l) {
  const a = ajustes(l), modo = modoMundo(l);
  if (modo === "lateral") {
    const H = altoJuego(), S = 340 / H, suelo = H * 0.8;
    return { modo, suelo, S, ancho: Math.round((a.longitud + 500) * S), alto: 340,
      aPx: (x, y) => [x * S, y * S], dePx: (px, py) => [Math.round(px / S), Math.round(Math.min(py / S, suelo - 20))] };
  }
  if (modo === "carriles") {
    const pxm = 9, alto = Math.round((a.longitud + 20) * pxm), cx = 160, carril = 95;
    return { modo, pxm, ancho: 320, alto,
      aPx: (c, m) => [cx + c * carril, alto - (m + 10) * pxm],
      dePx: (px, py) => [Math.max(-1, Math.min(1, Math.round((px - cx) / carril))), Math.max(0, Math.round((alto - py) / pxm - 10))] };
  }
  const lado = ladoArena(a), S = 520 / lado;
  return { modo, lado, S, ancho: 520, alto: 520,
    aPx: (x, y) => [x * S, y * S], dePx: (px, py) => [Math.max(0.5, Math.min(lado - 0.5, +(px / S).toFixed(1))), Math.max(0.5, Math.min(lado - 0.5, +(py / S).toFixed(1)))] };
}

let pseq = 0;
const nuevaPieza = (t, x, y, extra) => ({ id: "p" + Date.now().toString(36) + (pseq++), t, x, y, ...(extra || {}) });

// Pista inicial para que el lienzo no empiece vacío.
function generarPiezas(l) {
  const a = ajustes(l), modo = modoMundo(l), r = rnd(P.lienzos.filter((x) => TIPOS[x.tipo].mundo).indexOf(l) + 1), out = [];
  const b = BASE[P.formato] || BASE["2d"], nObs = Math.round(b.obstaculos / (modo === "carriles" ? 2 : 1.5)), nCol = Math.round(b.coleccionables / 2);
  if (modo === "lateral") {
    const suelo = altoJuego() * 0.8, L = a.longitud;
    out.push(nuevaPieza("jugador", 150, suelo - 40));
    for (let i = 0; i < nObs; i++) out.push(nuevaPieza("obstaculo", Math.round(600 + (i + r() * 0.6) * (L - 900) / nObs), suelo - 30));
    for (let i = 0; i < nCol; i++) out.push(nuevaPieza("moneda", Math.round(400 + i * (L - 600) / nCol), Math.round(suelo - 80 - r() * 200)));
    out.push(nuevaPieza("plataforma", Math.round(L * 0.45), Math.round(suelo - 220), { w: 300 }));
    out.push(nuevaPieza("meta", L, suelo - 120));
  } else if (modo === "carriles") {
    const L = a.longitud;
    for (let i = 0; i < nObs; i++) out.push(nuevaPieza("obstaculo", Math.floor(r() * 3) - 1, Math.round(25 + (i + r() * 0.5) * (L - 40) / nObs)));
    for (let i = 0; i < nCol; i++) out.push(nuevaPieza("moneda", Math.floor(r() * 3) - 1, Math.round(10 + i * (L - 20) / nCol)));
    out.push(nuevaPieza("meta", 0, L));
  } else {
    const lado = ladoArena(a);
    out.push(nuevaPieza("jugador", +(lado / 2).toFixed(1), +(lado - 2).toFixed(1)));
    for (let i = 0; i < Math.min(nObs, 10); i++) out.push(nuevaPieza("obstaculo", +(2 + r() * (lado - 4)).toFixed(1), +(2 + r() * (lado - 8)).toFixed(1)));
    for (let i = 0; i < nCol; i++) out.push(nuevaPieza("moneda", +(1 + r() * (lado - 2)).toFixed(1), +(1 + r() * (lado - 2)).toFixed(1)));
    out.push(nuevaPieza("meta", +(lado / 2).toFixed(1), 2));
  }
  return out;
}

// Si el tipo de mundo cambió (por ejemplo, otra cámara), la pista se vuelve a armar.
function asegurarPiezas(l) {
  const modo = modoMundo(l);
  if (!Array.isArray(l.piezas) || l.piezasModo !== modo) { l.piezas = generarPiezas(l); l.piezasModo = modo; }
  return l.piezas;
}

let piezaSel = null;
let scrollPista = { x: 0, y: null };

function editorPista(l) {
  asegurarPiezas(l);
  const a = ajustes(l), g = geoPista(l), modo = g.modo;
  const paleta = Object.entries(TIPOS_PIEZA).filter(([, v]) => v.modos.includes(modo)).map(([k, v]) =>
    `<button class="ficha-p" data-pieza="${k}" title="Arrastra al lienzo"><span>${v.e}</span>${k === "moneda" ? esc(a.nombreColeccionable.replace(/s$/i, "") || "Moneda") : v.n}</button>`).join("");
  let fondo;
  if (modo === "lateral") {
    const [, sy] = g.aPx(0, g.suelo);
    fondo = `background:linear-gradient(${a.cielo} ${sy}px, ${a.suelo} ${sy}px)`;
  } else if (modo === "carriles") {
    fondo = `background:${a.cielo};`;
  } else fondo = `background:${a.suelo}`;
  const carrilesHtml = modo === "carriles" ? `<div class="carriles" style="background:${a.suelo}"><i></i><i></i></div>` : "";
  const piezasHtml = l.piezas.map((p) => {
    const [px, py] = g.aPx(p.x, p.y), t = TIPOS_PIEZA[p.t];
    if (!t) return "";
    const sel = p.id === piezaSel ? " sel" : "";
    if (p.t === "plataforma") return `<div class="pz plat${sel}" data-pid="${p.id}" style="left:${px}px;top:${py}px;width:${(p.w || 300) * g.S}px;background:${a.suelo}"></div>`;
    const color = p.t === "jugador" ? `--c:${(P.personajes[0] || {}).color || "#ff8a3d"};` : "";
    return `<div class="pz pz-${p.t}${sel}" data-pid="${p.id}" style="${color}left:${px}px;top:${py}px">${t.e}</div>`;
  }).join("");
  const p = l.piezas.find((x) => x.id === piezaSel);
  const barra = p ? `<div class="barra-pz"><b>${TIPOS_PIEZA[p.t].e} ${TIPOS_PIEZA[p.t].n}</b>
      ${p.t === "plataforma" ? `<button data-pz-acc="angosta">↔ Más angosta</button><button data-pz-acc="ancha">↔ Más ancha</button>` : ""}
      ${!TIPOS_PIEZA[p.t].unico ? `<button data-pz-acc="copiar">⧉ Copiar</button>` : ""}
      ${p.t !== "jugador" ? `<button data-pz-acc="borrar" class="rojo">🗑 Quitar</button>` : ""}</div>`
    : `<div class="barra-pz nota">Arrastra una pieza de arriba al lienzo. Toca una pieza del lienzo para moverla o quitarla.</div>`;
  return `<div class="paleta">${paleta}</div>${barra}
    <div id="pista-scroll" class="pista-scroll m-${modo}"><div id="pista" class="pista" style="width:${g.ancho}px;height:${g.alto}px;${fondo}">${carrilesHtml}${piezasHtml}</div></div>`;
}

function engancharPista(l) {
  const sc = document.getElementById("pista-scroll"), pista = document.getElementById("pista");
  if (!sc) return;
  const g = geoPista(l);
  if (scrollPista.y === null && g.modo === "carriles") scrollPista.y = g.alto;
  sc.scrollLeft = scrollPista.x; sc.scrollTop = scrollPista.y || 0;
  sc.onscroll = () => { scrollPista = { x: sc.scrollLeft, y: sc.scrollTop }; };
  const aMundo = (cx, cy) => { const r = pista.getBoundingClientRect(); return g.dePx(cx - r.left, cy - r.top); };
  const dentro = (cx, cy) => { const r = sc.getBoundingClientRect(); return cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom; };
  const ajustarY = (t, x, y) => {
    if (g.modo !== "lateral") return y;
    if (t === "obstaculo" || t === "enemigo") return g.suelo - 30;
    if (t === "jugador") return Math.min(y, g.suelo - 40);
    return y;
  };
  const poner = (t, x, y) => {
    const tp = TIPOS_PIEZA[t];
    if (tp.unico) l.piezas = l.piezas.filter((p) => p.t !== t);
    const p = nuevaPieza(t, x, ajustarY(t, x, y), t === "plataforma" ? { w: 300 } : null);
    l.piezas.push(p); piezaSel = p.id; gd.msg = ""; dibujar();
  };
  // Arrastrar desde la paleta
  document.querySelectorAll("[data-pieza]").forEach((b) => (b.onpointerdown = (ev) => {
    ev.preventDefault();
    const t = b.dataset.pieza, fantasma = document.createElement("div");
    fantasma.className = "fantasma"; fantasma.textContent = TIPOS_PIEZA[t].e;
    document.body.appendChild(fantasma);
    let movio = false;
    const mover = (e) => { movio = true; fantasma.style.left = e.clientX + "px"; fantasma.style.top = e.clientY + "px"; };
    mover(ev); movio = false;
    const soltar = (e) => {
      removeEventListener("pointermove", mover); removeEventListener("pointerup", soltar); fantasma.remove();
      if (movio && dentro(e.clientX, e.clientY)) { const [x, y] = aMundo(e.clientX, e.clientY); poner(t, x, y); }
      else if (!movio) { // un toque: lo pone en el centro de lo que se ve
        const r = sc.getBoundingClientRect(); const [x, y] = aMundo(r.left + r.width / 2, r.top + r.height / 2); poner(t, x, y);
      }
    };
    addEventListener("pointermove", mover); addEventListener("pointerup", soltar);
  }));
  // Mover piezas del lienzo
  pista.querySelectorAll(".pz").forEach((el) => (el.onpointerdown = (ev) => {
    ev.preventDefault(); ev.stopPropagation();
    const p = l.piezas.find((x) => x.id === el.dataset.pid);
    const r0 = el.getBoundingClientRect(), dx = ev.clientX - r0.left, dy = ev.clientY - r0.top;
    const cambio = piezaSel !== p.id; piezaSel = p.id;
    let movio = false;
    el.setPointerCapture(ev.pointerId);
    el.onpointermove = (e) => {
      movio = true;
      const rp = pista.getBoundingClientRect();
      const ox = p.t === "plataforma" ? 0 : r0.width / 2, oy = p.t === "plataforma" ? 0 : r0.height / 2;
      const [x, y] = g.dePx(e.clientX - rp.left - dx + ox, e.clientY - rp.top - dy + oy);
      p.x = x; p.y = ajustarY(p.t, x, y);
      const [px, py] = g.aPx(p.x, p.y); el.style.left = px + "px"; el.style.top = py + "px";
    };
    el.onpointerup = () => { el.onpointermove = el.onpointerup = null; if (movio || cambio) dibujar(); };
  }));
  pista.onpointerdown = () => { if (piezaSel) { piezaSel = null; dibujar(); } };
  document.querySelectorAll("[data-pz-acc]").forEach((b) => (b.onclick = () => {
    const p = l.piezas.find((x) => x.id === piezaSel); if (!p) return;
    const acc = b.dataset.pzAcc;
    if (acc === "borrar") { l.piezas = l.piezas.filter((x) => x !== p); piezaSel = null; }
    if (acc === "ancha") p.w = Math.min(2000, (p.w || 300) + 100);
    if (acc === "angosta") p.w = Math.max(100, (p.w || 300) - 100);
    if (acc === "copiar") {
      const c = nuevaPieza(p.t, p.x, p.y, p.w ? { w: p.w } : null);
      if (g.modo === "lateral") c.x += 150; else if (g.modo === "carriles") c.y += 8; else c.x = Math.min(g.lado - 0.5, c.x + 2);
      l.piezas.push(c); piezaSel = c.id;
    }
    dibujar();
  }));
}

const CSS_PISTA = `
  .paleta{display:flex;flex-wrap:wrap;gap:10px;margin:10px 0}
  .ficha-p{display:flex;flex-direction:column;align-items:center;gap:2px;min-width:92px;padding:10px 8px;border-radius:16px;background:#fff;border:3px solid #ffd2ad;font-size:15px;font-weight:600;cursor:grab;touch-action:none;user-select:none}
  .ficha-p span{font-size:34px;line-height:1}.ficha-p:hover{border-color:#ff8a3d;transform:translateY(-2px)}
  .barra-pz{display:flex;gap:8px;align-items:center;flex-wrap:wrap;min-height:44px;margin-bottom:8px}
  .barra-pz button{padding:8px 12px;font-size:15px;background:#ffe9d6}.barra-pz .rojo{background:#ffd6d6}
  .pista-scroll{overflow:auto;border:4px solid #ffd2ad;border-radius:14px;background:#fff;max-width:100%}
  .pista-scroll.m-lateral{max-height:380px}.pista-scroll.m-carriles{max-height:520px;width:max-content}.pista-scroll.m-arriba{max-height:560px;width:max-content}
  .pista{position:relative;touch-action:none}
  .carriles{position:absolute;left:15px;right:15px;top:0;bottom:0;display:flex;justify-content:space-evenly}
  .carriles i{width:0;border-left:3px dashed #ffffffaa;margin-left:0}
  .pz{position:absolute;transform:translate(-50%,-50%);font-size:30px;line-height:1;cursor:grab;user-select:none;touch-action:none;filter:drop-shadow(0 2px 2px #0005)}
  .pz.sel{outline:3px dashed #ff2d7a;outline-offset:4px;border-radius:8px}
  .pz-jugador{background:var(--c);border-radius:10px;padding:4px}
  .pz-meta{font-size:40px}
  .pz.plat{transform:none;height:14px;border-radius:6px;border:2px solid #0004;filter:none}
  .fantasma{position:fixed;z-index:99;font-size:40px;pointer-events:none;transform:translate(-50%,-50%)}`;
