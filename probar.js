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
  const cv = document.getElementById("pr-canvas"), g = cv.getContext("2d");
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

  const piezas = asegurarPiezas(l).map((p) => ({ ...p }));
  const de = (t) => piezas.filter((p) => p.t === t);
  const meta0 = de("meta")[0], jug0 = de("jugador")[0];
  let tiempo = 0;
  const premio = () => { PR.puntos++; PR.monedas++; };

  if (modo === "carriles") {
    const L = meta0 ? meta0.y : a.longitud;
    const obs = de("obstaculo").map((p) => ({ c: p.x, z: p.y })), col = de("moneda").map((p) => ({ c: p.x, z: p.y }));
    const ene = de("enemigo").map((p) => ({ c0: p.x, c: p.x, z: p.y }));
    let carril = 0, z = 0, alt = 0, vy = 0, x = 0;
    J.alPulsar = (k) => {
      if (k === "ArrowLeft") carril = Math.max(-1, carril - 1);
      if (k === "ArrowRight") carril = Math.min(1, carril + 1);
      if ((k === "ArrowUp" || k === " ") && alt <= 0) vy = 9;
      if (k === "toque" && J.toque) { if (J.toque.x < 0.33) carril = Math.max(-1, carril - 1); else if (J.toque.x > 0.66) carril = Math.min(1, carril + 1); else if (alt <= 0) vy = 9; }
    };
    const pxm = H / 30, cx = (c) => W / 2 + c * W * 0.27;
    paso = (dt) => {
      tiempo += dt;
      z += vel * dt; vy -= 25 * dt; alt = Math.max(0, alt + vy * dt); if (alt <= 0) vy = 0;
      x += (carril - x) * Math.min(1, dt * 12);
      for (const e of ene) e.c = Math.max(-1, Math.min(1, Math.round(Math.sin(tiempo * 1.5 + e.z) * 1.4)));
      for (const o of [...obs, ...ene]) if (inv <= 0 && Math.abs(o.z - z) < 0.8 && o.c === carril && Math.abs(x - carril) < 0.5 && alt < 1.1) golpe();
      for (let i = col.length - 1; i >= 0; i--) if (Math.abs(col[i].z - z) < 0.8 && col[i].c === carril) { col.splice(i, 1); premio(); }
      if (z >= L && !fin) { fin = true; setTimeout(prGanar, 50); }
      g.fillStyle = a.cielo; g.fillRect(0, 0, W, H);
      g.fillStyle = a.suelo; g.fillRect(W * 0.08, 0, W * 0.84, H);
      g.strokeStyle = "#ffffff88"; g.setLineDash([12, 12]); g.lineDashOffset = -(z * pxm) % 24;
      [-0.5, 0.5].forEach((c) => { g.beginPath(); g.moveTo(cx(c), 0); g.lineTo(cx(c), H); g.stroke(); });
      g.setLineDash([]);
      const py = H * 0.8, sy = (zz) => py - (zz - z) * pxm;
      g.font = "30px system-ui"; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillStyle = "#fff"; g.fillRect(W * 0.08, sy(L) - 4, W * 0.84, 8);
      const emoji = (txt, c, zz) => { const y = sy(zz); if (y > -30 && y < H + 30) g.fillText(txt, cx(c), y); };
      for (const o of obs) emoji("🌵", o.c, o.z);
      for (const o of ene) emoji("👾", o.c, o.z);
      for (const o of col) emoji("⭐", o.c, o.z);
      if (a.perseguidor) { g.fillStyle = "#6a3a80"; g.fillRect(cx(x) - 22, py + 30 + (3 - (a.vidas - PR.vidas)) * 12, 44, 44); }
      const s = 1 + alt * 0.15;
      g.globalAlpha = inv > 0 && Math.floor(inv * 10) % 2 ? 0.4 : 1;
      g.fillStyle = colJ; g.fillRect(cx(x) - 16 * s, py - 24 * s, 32 * s, 48 * s); g.font = `${Math.round(30 * s)}px system-ui`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("🧒", cx(x), py); g.textAlign = "start"; g.textBaseline = "alphabetic"; g.globalAlpha = 1;
      g.textAlign = "start"; g.textBaseline = "alphabetic";
      return `${a.nombreColeccionable}: ${PR.puntos}   Vidas: ${PR.vidas}   ${Math.floor(z)} m`;
    };
  } else if (modo === "lateral") {
    const k = H / 1280 * (P.orientacion === "vertical" ? 1 : 1280 / 720), suelo = H * 0.8 / k;
    const L = meta0 ? meta0.x : a.longitud;
    const obs = de("obstaculo"), col = de("moneda"), plats = de("plataforma").map((p) => ({ ...p, w: p.w || 300 }));
    const ene = de("enemigo").map((p) => ({ x0: p.x, x: p.x }));
    const inicio = jug0 ? { x: jug0.x, y: Math.min(jug0.y, suelo - 40) } : { x: 150, y: suelo - 40 };
    const j = { x: inicio.x, y: inicio.y, vx: 0, vy: 0, piso: false };
    let cam = 0;
    paso = (dt) => {
      tiempo += dt;
      let dx = (J.teclas.ArrowRight ? 1 : 0) - (J.teclas.ArrowLeft ? 1 : 0);
      if (J.toque && !a.correrSolo) dx = J.toque.x < 0.33 ? -1 : J.toque.x > 0.66 ? 1 : dx;
      if (a.correrSolo) dx = 1;
      j.vx = dx * vel; j.vy += 1800 * dt;
      const salta = J.teclas[" "] || J.teclas.ArrowUp || (J.toque && (a.correrSolo || (J.toque.x >= 0.33 && J.toque.x <= 0.66)));
      if (salta && j.piso) j.vy = -760;
      const pieAntes = j.y + 40;
      j.x = Math.max(0, j.x + j.vx * dt); j.y += j.vy * dt; j.piso = false;
      if (j.y + 40 >= suelo) { j.y = suelo - 40; j.vy = 0; j.piso = true; }
      for (const p of plats) if (j.vy >= 0 && pieAntes <= p.y + 2 && j.y + 40 >= p.y && j.x + 20 > p.x && j.x - 20 < p.x + p.w) { j.y = p.y - 40; j.vy = 0; j.piso = true; }
      for (const e of ene) e.x = e.x0 + Math.sin(tiempo * 1.2) * 150;
      for (const o of [...obs, ...ene]) if (Math.abs(o.x - j.x) < 55 && j.y + 40 > suelo - 60) golpe();
      for (let i = col.length - 1; i >= 0; i--) if (Math.abs(col[i].x - j.x) < 45 && Math.abs(col[i].y - j.y) < 60) { col.splice(i, 1); premio(); }
      if (j.x >= L - 20 && !fin) { fin = true; setTimeout(prGanar, 50); }
      cam = l.camara === "Lateral fija" ? Math.max(cam, j.x - W / k / 2) : j.x - W / k / 3;
      const X = (v) => (v - cam) * k, Y = (v) => v * k;
      g.fillStyle = a.cielo; g.fillRect(0, 0, W, H);
      g.fillStyle = a.suelo; g.fillRect(0, Y(suelo), W, H);
      for (const p of plats) { g.fillStyle = a.suelo; g.fillRect(X(p.x), Y(p.y), p.w * k, 40 * k); g.strokeStyle = "#0004"; g.strokeRect(X(p.x), Y(p.y), p.w * k, 40 * k); }
      g.font = `${Math.round(90 * k)}px system-ui`; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText("🏁", X(L), Y(suelo - 120));
      for (const o of obs) g.fillText("🌵", X(o.x), Y(suelo - 35));
      for (const o of ene) g.fillText("👾", X(o.x), Y(suelo - 35));
      g.font = `${Math.round(60 * k)}px system-ui`;
      for (const o of col) g.fillText("⭐", X(o.x), Y(o.y));
      g.textAlign = "start"; g.textBaseline = "alphabetic";
      g.globalAlpha = inv > 0 && Math.floor(inv * 10) % 2 ? 0.4 : 1;
      g.fillStyle = colJ; g.fillRect(X(j.x - 28), Y(j.y - 40), 56 * k, 80 * k); g.font = `${Math.round(52 * k)}px system-ui`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("🧒", X(j.x), Y(j.y)); g.textAlign = "start"; g.textBaseline = "alphabetic"; g.globalAlpha = 1;
      if (j.y > suelo + 400) { golpe(); j.x = inicio.x; j.y = inicio.y; j.vy = 0; }
      return `${a.nombreColeccionable}: ${PR.puntos}   Vidas: ${PR.vidas}`;
    };
  } else {
    const lado = ladoArena(a);
    const obs = de("obstaculo"), col = de("moneda"), ene = de("enemigo").map((p) => ({ x0: p.x, x: p.x, y: p.y }));
    const meta = meta0 ? { x: meta0.x, y: meta0.y } : { x: lado / 2, y: 2 };
    const j = jug0 ? { x: jug0.x, y: jug0.y } : { x: lado / 2, y: lado - 2 }, en = { x: meta.x, y: meta.y };
    const esc3 = Math.min(W, H) / 16, v3 = P.formato === "3d" ? vel : vel / 40;
    paso = (dt) => {
      tiempo += dt;
      let dx = (J.teclas.ArrowRight ? 1 : 0) - (J.teclas.ArrowLeft ? 1 : 0), dy = (J.teclas.ArrowDown ? 1 : 0) - (J.teclas.ArrowUp ? 1 : 0);
      if (J.toque) { dx = Math.sign(J.toque.x - 0.5) * (Math.abs(J.toque.x - 0.5) > 0.1); dy = Math.sign(J.toque.y - 0.5) * (Math.abs(J.toque.y - 0.5) > 0.1); }
      const n = Math.hypot(dx, dy) || 1;
      j.x = Math.min(lado - 0.5, Math.max(0.5, j.x + (dx / n) * v3 * dt)); j.y = Math.min(lado - 0.5, Math.max(0.5, j.y + (dy / n) * v3 * dt));
      for (const e of ene) e.x = Math.min(lado - 0.5, Math.max(0.5, e.x0 + Math.sin(tiempo * 1.2) * 3));
      for (const o of [...obs, ...ene]) if (Math.hypot(o.x - j.x, o.y - j.y) < 1.3) golpe();
      if (a.perseguidor) { const d = Math.hypot(j.x - en.x, j.y - en.y) || 1; en.x += (j.x - en.x) / d * v3 * 0.55 * dt; en.y += (j.y - en.y) / d * v3 * 0.55 * dt; if (d < 1.4) golpe(); }
      for (let i = col.length - 1; i >= 0; i--) if (Math.hypot(col[i].x - j.x, col[i].y - j.y) < 1.2) { col.splice(i, 1); premio(); }
      const necesita = P.formato === "3d" ? col.length === 0 : true;
      if (necesita && Math.hypot(meta.x - j.x, meta.y - j.y) < 1.5 && !fin) { fin = true; setTimeout(prGanar, 50); }
      const X = (v) => (v - j.x) * esc3 + W / 2, Y = (v) => (v - j.y) * esc3 + H / 2;
      g.fillStyle = a.cielo; g.fillRect(0, 0, W, H);
      g.fillStyle = a.suelo; g.fillRect(X(0), Y(0), lado * esc3, lado * esc3);
      g.font = `${Math.round(esc3 * 1.4)}px system-ui`; g.textAlign = "center"; g.textBaseline = "middle";
      g.globalAlpha = necesita ? 1 : 0.4; g.fillText("🏁", X(meta.x), Y(meta.y)); g.globalAlpha = 1;
      for (const o of obs) g.fillText("🌵", X(o.x), Y(o.y));
      for (const o of ene) g.fillText("👾", X(o.x), Y(o.y));
      g.font = `${Math.round(esc3 * 0.9)}px system-ui`;
      for (const o of col) g.fillText("⭐", X(o.x), Y(o.y));
      g.textAlign = "start"; g.textBaseline = "alphabetic";
      if (a.perseguidor) { g.fillStyle = "#6a3a80"; g.fillRect(X(en.x) - esc3 * 0.7, Y(en.y) - esc3 * 0.7, esc3 * 1.4, esc3 * 1.4); }
      g.globalAlpha = inv > 0 && Math.floor(inv * 10) % 2 ? 0.4 : 1;
      g.fillStyle = colJ; g.beginPath(); g.arc(X(j.x), Y(j.y), esc3 * 0.5, 0, 7); g.fill(); g.font = `${Math.round(esc3 * 0.75)}px system-ui`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("🧒", X(j.x), Y(j.y)); g.textAlign = "start"; g.textBaseline = "alphabetic"; g.globalAlpha = 1;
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
      g.font = "bold 18px system-ui"; g.lineWidth = 4; g.lineJoin = "round"; g.strokeStyle = "#000"; g.strokeText(txt, 12, 26); g.fillStyle = "#fff"; g.fillText(txt, 12, 26);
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
