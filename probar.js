// Modo "Probar": juega tu juego dentro del estudio (versión rápida, antes de exportar a Godot).
// Imita lo que hace scripts/juego.gd: ir de pantalla en pantalla, pausa, ganar, perder.
const PR = { on: false };

function rnd(semilla) { let a = semilla * 9973 + 1; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function abrirProbar(inicioId) {
  P.probado = true;
  const mundos = P.lienzos.filter((l) => TIPOS[l.tipo].mundo);
  Object.assign(PR, { on: true, personaje: 0, dificultad: 1, puntos: 0, monedas: 0, vidas: 0, mundo: 0, mundos, pausa: false, juego: null });
  const cap = document.createElement("div");
  cap.id = "probar";
  cap.innerHTML = `<div class="pr-barra"><b>▶ Probando: ${esc(P.titulo || "mi juego")}</b><span class="nota">Flechas para moverte, Espacio para saltar, Esc para pausar</span><button id="pr-cerrar">✕ Salir de Probar</button></div><div id="pr-pantalla"></div>`;
  document.body.appendChild(cap);
  document.getElementById("pr-cerrar").onclick = cerrarProbar;
  PR.tecla = (e) => {
    if (!PR.juego) return;
    if (e.key === "Escape") { prPausar(); return; }
    PR.juego.teclas[e.key] = e.type === "keydown";
    if (e.type === "keydown" && PR.juego.alPulsar) PR.juego.alPulsar(e.key);
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) e.preventDefault();
  };
  addEventListener("keydown", PR.tecla); addEventListener("keyup", PR.tecla);
  const ini = P.lienzos.find((l) => l.id === inicioId) || P.lienzos.find((l) => l.tipo === "inicio") || P.lienzos[0];
  prIr(ini ? ini.id : null);
}

function cerrarProbar() {
  PR.on = false; if (PR.juego) PR.juego.parar = true; PR.juego = null;
  removeEventListener("keydown", PR.tecla); removeEventListener("keyup", PR.tecla);
  document.getElementById("probar")?.remove();
  dibujar();
}

const prRuta = (tipo) => P.lienzos.find((l) => l.tipo === tipo);

function prIr(id) {
  if (PR.juego) PR.juego.parar = true;
  PR.juego = null; PR.pausa = false;
  document.getElementById("pr-pausa")?.remove();
  const l = P.lienzos.find((x) => x.id === id);
  const caja = document.getElementById("pr-pantalla");
  if (!l) { caja.innerHTML = `<div class="pr-msg">Este botón no lleva a ninguna pantalla todavía.</div>`; return; }
  PR.actual = l.id;
  if (TIPOS[l.tipo].mundo) { PR.mundo = PR.mundos.indexOf(l); PR.puntos = 0; return prJugar(l, caja); }
  caja.innerHTML = "";
  caja.appendChild(prPantalla(l));
}

function prPantalla(l) {
  const t = TAM(), esc2 = Math.min((innerHeight - 90) / t.h, (innerWidth - 40) / t.w, 2);
  const d = document.createElement("div");
  d.className = "pr-ui"; d.style.cssText = `width:${t.w}px;height:${t.h}px;transform:scale(${esc2});`;
  const vivo = (s) => String(s ?? "").replace(/\{puntos\}/g, PR.puntos).replace(/\{monedas\}/g, PR.monedas).replace(/\{vidas\}/g, PR.vidas)
    .replace(/\{personaje\}/g, (P.personajes[PR.personaje] || {}).nombre || "");
  d.innerHTML = l.capas.filter((c) => c.visible).map((c) => htmlCapa({ ...c, texto: vivo(c.texto) }).replace("selc", "")).join("");
  d.querySelectorAll(".capa").forEach((el) => {
    const c = l.capas.find((x) => x.id === el.dataset.cid);
    if (c.tipo !== "boton") return;
    el.style.cursor = "pointer";
    el.onclick = () => prAccion(c.destino);
  });
  return d;
}

function prAccion(destino) {
  if (!destino) { prIr(null); return; }
  if (!destino.startsWith("@")) { prIr(destino); return; }
  const [a, v] = destino.slice(1).split(":");
  if (a === "continuar") prContinuar();
  if (a === "reintentar") prIr(PR.mundos[PR.mundo]?.id ?? prRuta("inicio")?.id);
  if (a === "siguiente") prSiguiente();
  if (a === "salir") cerrarProbar();
  if (a === "personaje") { PR.personaje = +v || 0; prIr(PR.mundos[0]?.id ?? prRuta("inicio")?.id); }
  if (a === "dificultad") { PR.dificultad = { facil: 0.8, normal: 1, dificil: 1.3 }[v] || 1; prIr((prRuta("personajes") || PR.mundos[0] || {}).id); }
}

function prSiguiente() { const m = PR.mundos[PR.mundo + 1]; prIr(m ? m.id : prRuta("inicio")?.id); }
function prGanar() { const r = prRuta("resultados"); r ? prIr(r.id) : prSiguiente(); }
function prPerder() { const g = prRuta("gameover"); g ? prIr(g.id) : prIr(PR.mundos[PR.mundo].id); }

function prPausar() {
  const p = prRuta("pausa");
  if (!p || PR.pausa || !PR.juego) return;
  PR.pausa = true;
  const cap = document.createElement("div");
  cap.id = "pr-pausa"; cap.appendChild(prPantalla(p));
  document.getElementById("pr-pantalla").appendChild(cap);
}
function prContinuar() { PR.pausa = false; document.getElementById("pr-pausa")?.remove(); }

// ---- mini juego en un canvas: una versión rápida del mundo que se exporta a Godot ----
function prJugar(l, caja) {
  const a = { ...ajustes(l) }, modo = P.formato === "2.5d" ? "carriles" : (P.formato === "3d" || l.camara === "Vista desde arriba") ? "arriba" : "lateral";
  if (P.formato === "2d") a.perseguidor = false; // el mundo 2D de Godot no tiene perseguidor
  const W = P.orientacion === "vertical" ? 360 : 640, H = P.orientacion === "vertical" ? 640 : 360;
  caja.innerHTML = `<div class="pr-juego"><canvas id="pr-canvas" width="${W}" height="${H}"></canvas><button id="pr-ii">II</button></div>`;
  document.getElementById("pr-ii").onclick = prPausar;
  const cv = document.getElementById("pr-canvas"), g = cv.getContext("2d"), r = rnd(PR.mundos.indexOf(l) + 1);
  const colJ = (P.personajes[PR.personaje] || {}).color || "#ff8a3d";
  const J = { teclas: {}, parar: false };
  PR.juego = J; PR.vidas = a.vidas;
  let inv = 0, fin = false;
  const golpe = () => { if (inv > 0) return; PR.vidas--; inv = 1.5; if (PR.vidas <= 0) { fin = true; setTimeout(prPerder, 50); } };
  const toque = (x, y) => { J.toque = { x: x / cv.clientWidth, y: y / cv.clientHeight }; };
  cv.onpointerdown = (e) => { toque(e.offsetX, e.offsetY); J.alPulsar && J.alPulsar("toque"); };
  cv.onpointerup = () => { J.toque = null; };
  const vel = a.velocidad * PR.dificultad;
  let paso;

  if (modo === "carriles") {
    const L = a.longitud, obs = [], col = [];
    for (let i = 0; i < a.obstaculos; i++) obs.push({ c: Math.floor(r() * 3) - 1, z: 25 + r() * (L - 35) });
    for (let i = 0; i < a.coleccionables; i++) col.push({ c: Math.floor(r() * 3) - 1, z: 10 + r() * (L - 15) });
    let carril = 0, z = 0, alt = 0, vy = 0, x = 0;
    J.alPulsar = (k) => {
      if (k === "ArrowLeft") carril = Math.max(-1, carril - 1);
      if (k === "ArrowRight") carril = Math.min(1, carril + 1);
      if ((k === "ArrowUp" || k === " ") && alt <= 0) vy = 9;
      if (k === "toque" && J.toque) { if (J.toque.x < 0.33) carril = Math.max(-1, carril - 1); else if (J.toque.x > 0.66) carril = Math.min(1, carril + 1); else if (alt <= 0) vy = 9; }
    };
    const pxm = H / 30, cx = (c) => W / 2 + c * W * 0.27;
    paso = (dt) => {
      z += vel * dt; vy -= 25 * dt; alt = Math.max(0, alt + vy * dt); if (alt <= 0) vy = 0;
      x += (carril - x) * Math.min(1, dt * 12);
      for (const o of obs) if (inv <= 0 && Math.abs(o.z - z) < 0.8 && o.c === carril && Math.abs(x - carril) < 0.5 && alt < 1.1) golpe();
      for (let i = col.length - 1; i >= 0; i--) if (Math.abs(col[i].z - z) < 0.8 && col[i].c === carril) { col.splice(i, 1); PR.puntos++; PR.monedas++; }
      if (z >= L && !fin) { fin = true; setTimeout(prGanar, 50); }
      g.fillStyle = a.cielo; g.fillRect(0, 0, W, H);
      g.fillStyle = a.suelo; g.fillRect(W * 0.08, 0, W * 0.84, H);
      g.strokeStyle = "#ffffff88"; g.setLineDash([12, 12]); g.lineDashOffset = -(z * pxm) % 24;
      [-0.5, 0.5].forEach((c) => { g.beginPath(); g.moveTo(cx(c), 0); g.lineTo(cx(c), H); g.stroke(); });
      g.setLineDash([]);
      const py = H * 0.8, sy = (zz) => py - (zz - z) * pxm;
      g.fillStyle = "#fff"; g.fillRect(W * 0.08, sy(L) - 4, W * 0.84, 8);
      g.fillStyle = a.colorObstaculo; for (const o of obs) { const y = sy(o.z); if (y > -30 && y < H + 30) g.fillRect(cx(o.c) - 26, y - 14, 52, 28); }
      g.fillStyle = a.colorColeccionable; for (const o of col) { const y = sy(o.z); if (y > -30 && y < H + 30) { g.beginPath(); g.arc(cx(o.c), y, 9, 0, 7); g.fill(); } }
      if (a.perseguidor) { g.fillStyle = "#6a3a80"; g.fillRect(cx(x) - 22, py + 30 + (3 - (a.vidas - PR.vidas)) * 12, 44, 44); }
      const s = 1 + alt * 0.15;
      g.globalAlpha = inv > 0 && Math.floor(inv * 10) % 2 ? 0.4 : 1;
      g.fillStyle = colJ; g.fillRect(cx(x) - 16 * s, py - 24 * s, 32 * s, 48 * s); g.globalAlpha = 1;
      return `${a.nombreColeccionable}: ${PR.puntos}   Vidas: ${PR.vidas}   ${Math.floor(z)} m`;
    };
  } else if (modo === "lateral") {
    const k = H / 1280 * (P.orientacion === "vertical" ? 1 : 1280 / 720), suelo = H * 0.8 / k, L = a.longitud, obs = [], col = [];
    for (let i = 0; i < a.obstaculos; i++) obs.push({ x: 600 + r() * (L - 800) });
    for (let i = 0; i < a.coleccionables; i++) col.push({ x: 400 + r() * (L - 500), y: suelo - 60 - r() * 240 });
    const j = { x: 150, y: suelo - 40, vx: 0, vy: 0 };
    let cam = 0;
    paso = (dt) => {
      let dx = (J.teclas.ArrowRight ? 1 : 0) - (J.teclas.ArrowLeft ? 1 : 0);
      if (J.toque && !a.correrSolo) dx = J.toque.x < 0.33 ? -1 : J.toque.x > 0.66 ? 1 : dx;
      if (a.correrSolo) dx = 1;
      j.vx = dx * vel; j.vy += 1800 * dt;
      const salta = J.teclas[" "] || J.teclas.ArrowUp || (J.toque && (a.correrSolo || (J.toque.x >= 0.33 && J.toque.x <= 0.66)));
      if (salta && j.y >= suelo - 40) j.vy = -760;
      j.x = Math.max(0, j.x + j.vx * dt); j.y = Math.min(suelo - 40, j.y + j.vy * dt);
      for (const o of obs) if (Math.abs(o.x + 30 - j.x) < 58 && j.y + 40 > suelo - 60) golpe();
      for (let i = col.length - 1; i >= 0; i--) if (Math.abs(col[i].x - j.x) < 40 && Math.abs(col[i].y - j.y) < 58) { col.splice(i, 1); PR.puntos++; PR.monedas++; }
      if (j.x >= L - 20 && !fin) { fin = true; setTimeout(prGanar, 50); }
      cam = l.camara === "Lateral fija" ? Math.max(cam, j.x - W / k / 2) : j.x - W / k / 3;
      const X = (v) => (v - cam) * k, Y = (v) => v * k;
      g.fillStyle = a.cielo; g.fillRect(0, 0, W, H);
      g.fillStyle = a.suelo; g.fillRect(0, Y(suelo), W, H);
      g.fillStyle = "#fff"; g.fillRect(X(L - 20), Y(suelo - 240), 40 * k, 240 * k);
      g.fillStyle = a.colorObstaculo; for (const o of obs) g.fillRect(X(o.x), Y(suelo - 60), 60 * k, 60 * k);
      g.fillStyle = a.colorColeccionable; for (const o of col) { g.beginPath(); g.arc(X(o.x), Y(o.y), 18 * k, 0, 7); g.fill(); }
      g.globalAlpha = inv > 0 && Math.floor(inv * 10) % 2 ? 0.4 : 1;
      g.fillStyle = colJ; g.fillRect(X(j.x - 28), Y(j.y - 40), 56 * k, 80 * k); g.globalAlpha = 1;
      return `${a.nombreColeccionable}: ${PR.puntos}   Vidas: ${PR.vidas}`;
    };
  } else {
    const lado = P.formato === "3d" ? a.longitud : a.longitud / 2 / 40, m = 0.5, obs = [], col = [];
    for (let i = 0; i < a.obstaculos; i++) obs.push({ x: m + 2 + r() * (lado - 4), y: m + 2 + r() * (lado - 8) });
    for (let i = 0; i < a.coleccionables; i++) col.push({ x: m + r() * (lado - 1), y: m + r() * (lado - 1) });
    const meta = { x: lado / 2, y: 2 }, j = { x: lado / 2, y: lado - 2 }, en = { x: lado / 2, y: 2 };
    const esc3 = Math.min(W, H) / 16, v3 = P.formato === "3d" ? vel : vel / 40;
    paso = (dt) => {
      let dx = (J.teclas.ArrowRight ? 1 : 0) - (J.teclas.ArrowLeft ? 1 : 0), dy = (J.teclas.ArrowDown ? 1 : 0) - (J.teclas.ArrowUp ? 1 : 0);
      if (J.toque) { dx = Math.sign(J.toque.x - 0.5) * (Math.abs(J.toque.x - 0.5) > 0.1); dy = Math.sign(J.toque.y - 0.5) * (Math.abs(J.toque.y - 0.5) > 0.1); }
      const n = Math.hypot(dx, dy) || 1;
      j.x = Math.min(lado - 0.5, Math.max(0.5, j.x + (dx / n) * v3 * dt)); j.y = Math.min(lado - 0.5, Math.max(0.5, j.y + (dy / n) * v3 * dt));
      for (const o of obs) if (Math.hypot(o.x - j.x, o.y - j.y) < 1.3) golpe();
      if (a.perseguidor) { const d = Math.hypot(j.x - en.x, j.y - en.y) || 1; en.x += (j.x - en.x) / d * v3 * 0.55 * dt; en.y += (j.y - en.y) / d * v3 * 0.55 * dt; if (d < 1.4) golpe(); }
      for (let i = col.length - 1; i >= 0; i--) if (Math.hypot(col[i].x - j.x, col[i].y - j.y) < 1.2) { col.splice(i, 1); PR.puntos++; PR.monedas++; }
      const necesita = P.formato === "3d" ? col.length === 0 : true;
      if (necesita && Math.hypot(meta.x - j.x, meta.y - j.y) < 1.5 && !fin) { fin = true; setTimeout(prGanar, 50); }
      const X = (v) => (v - j.x) * esc3 + W / 2, Y = (v) => (v - j.y) * esc3 + H / 2;
      g.fillStyle = a.cielo; g.fillRect(0, 0, W, H);
      g.fillStyle = a.suelo; g.fillRect(X(0), Y(0), lado * esc3, lado * esc3);
      g.fillStyle = necesita ? "#fff" : "#ffffff55"; g.beginPath(); g.arc(X(meta.x), Y(meta.y), esc3, 0, 7); g.fill();
      g.fillStyle = a.colorObstaculo; for (const o of obs) g.fillRect(X(o.x) - esc3 * 0.75, Y(o.y) - esc3 * 0.75, esc3 * 1.5, esc3 * 1.5);
      g.fillStyle = a.colorColeccionable; for (const o of col) { g.beginPath(); g.arc(X(o.x), Y(o.y), esc3 * 0.35, 0, 7); g.fill(); }
      if (a.perseguidor) { g.fillStyle = "#6a3a80"; g.fillRect(X(en.x) - esc3 * 0.7, Y(en.y) - esc3 * 0.7, esc3 * 1.4, esc3 * 1.4); }
      g.globalAlpha = inv > 0 && Math.floor(inv * 10) % 2 ? 0.4 : 1;
      g.fillStyle = colJ; g.beginPath(); g.arc(X(j.x), Y(j.y), esc3 * 0.5, 0, 7); g.fill(); g.globalAlpha = 1;
      return `${a.nombreColeccionable}: ${PR.puntos}${P.formato === "3d" ? ` (faltan ${col.length})` : ""}   Vidas: ${PR.vidas}`;
    };
  }
  J.paso = paso;
  let antes = performance.now();
  const bucle = (ahora) => {
    if (J.parar) return;
    const dt = Math.min(0.05, (ahora - antes) / 1000); antes = ahora;
    if (!PR.pausa) {
      inv = Math.max(0, inv - dt);
      const txt = paso(dt);
      g.font = "bold 18px system-ui"; g.lineWidth = 4; g.strokeStyle = "#000"; g.strokeText(txt, 12, 26); g.fillStyle = "#fff"; g.fillText(txt, 12, 26);
    }
    requestAnimationFrame(bucle);
  };
  requestAnimationFrame(bucle);
}

const CSS_PROBAR = `
  #probar{position:fixed;inset:0;background:#1d1d2b;z-index:50;display:flex;flex-direction:column}
  .pr-barra{display:flex;gap:16px;align-items:center;padding:8px 16px;background:#ff8a3d;color:#fff}.pr-barra .nota{color:#fff;flex:1}
  .pr-barra button{background:#fff;color:#c55;padding:8px 14px;font-size:15px}
  #pr-pantalla{flex:1;display:flex;align-items:center;justify-content:center;position:relative;overflow:hidden}
  .pr-ui{position:relative;overflow:hidden;background:#fff;flex:none;transform-origin:center}
  .pr-msg{color:#fff;font-size:20px}
  .pr-juego{position:relative}.pr-juego canvas{max-height:calc(100vh - 80px);max-width:calc(100vw - 20px);background:#000;display:block}
  #pr-ii{position:absolute;top:8px;right:8px;padding:6px 12px;font-weight:700}
  #pr-pausa{position:absolute;inset:0;background:#0008;display:flex;align-items:center;justify-content:center}`;
