@tool
extends ScrollContainer
## Godito: mira lo que estás editando, te dice qué falta, te muestra dónde está y puede hacerlo por ti.

const UI := preload("ui.gd")
const Crear := preload("crear.gd")

var plugin: EditorPlugin
var panel: Node ## El panel de piezas (para resaltar fichas).
var _caja: VBoxContainer
var _firma := ""
var _mensaje := ""
var _reloj: Timer


func _ready() -> void:
	name = "Godito"
	horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	_caja = VBoxContainer.new()
	_caja.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_caja.add_theme_constant_override("separation", int(UI.s(8)))
	add_child(_caja)
	_reloj = Timer.new()
	_reloj.wait_time = 1.0
	_reloj.autostart = true
	_reloj.timeout.connect(refrescar)
	add_child(_reloj)
	refrescar()


func decir(texto: String) -> void:
	_mensaje = texto
	_firma = ""
	refrescar()


## Revisa la escena abierta y arma la lista de cosas pendientes.
func pendientes() -> Array:
	var out := []
	if not Crear.configurado():
		out.append({"m": "Empecemos tu juego", "c": "Pulsa «Crear juego» arriba, al centro, y responde unas preguntas.", "hacer": "inicio"})
		return out
	var raiz := EditorInterface.get_edited_scene_root()
	if raiz == null:
		out.append({"m": "Abre algo para editar", "c": "En la pestaña «Crear juego» toca una pantalla o un mundo.", "hacer": "inicio"})
		return out
	var ruta := raiz.scene_file_path
	var script_raiz := raiz.get_script() as Script
	var ruta_script := script_raiz.resource_path if script_raiz != null else ""
	if raiz is Control:
		_revisar_pantalla(raiz, ruta.get_file().get_basename(), out)
	elif ruta_script.ends_with("mundo_2d.gd") or ruta_script.ends_with("mundo_3d.gd"):
		_revisar_mundo(raiz, ruta_script.ends_with("mundo_3d.gd"), out)
	return out


func _hijos_con_script(raiz: Node, fin: String) -> Array[Node]:
	var out: Array[Node] = []
	for hijo in raiz.get_children():
		var sc := hijo.get_script() as Script
		if sc != null and sc.resource_path.ends_with(fin):
			out.append(hijo)
	return out


func _revisar_mundo(raiz: Node, es_3d: bool, out: Array) -> void:
	var sufijo := "_3d" if es_3d else "_2d"
	var piezas := _hijos_con_script(raiz, "pieza" + sufijo + ".gd")
	var cuenta := {"moneda": 0, "obstaculo": 0, "meta": 0, "enemigo": 0}
	for p in piezas:
		var t: String = p.get("tipo")
		cuenta[t] = int(cuenta.get(t, 0)) + 1
	if _hijos_con_script(raiz, "jugador" + sufijo + ".gd").is_empty():
		out.append({"m": "Falta el jugador", "c": "Sin jugador no hay a quién controlar.", "pieza": "jugador" + sufijo + ".tscn"})
	if _hijos_con_script(raiz, "plataforma" + sufijo + ".gd").is_empty():
		out.append({"m": "Falta el suelo", "c": "El jugador necesita dónde pisar.", "pieza": "plataforma" + sufijo + ".tscn",
			"props": {"tamano": Vector3(30, 1, 70), "position": Vector3(0, -0.5, -30)} if es_3d else {"ancho": 4000.0, "alto": 300.0, "position": Vector2(-300, Crear.tam().y * 0.78)}})
	if cuenta["meta"] == 0:
		out.append({"m": "Falta la meta", "c": "Al llegar a la meta se gana el mundo.", "pieza": "meta" + sufijo + ".tscn"})
	if cuenta["moneda"] == 0:
		out.append({"m": "No hay nada que recoger", "c": "Pon monedas (o huevos, o estrellas) para sumar puntos.", "pieza": "moneda" + sufijo + ".tscn"})
	if cuenta["obstaculo"] + cuenta["enemigo"] == 0:
		out.append({"m": "No hay obstáculos", "c": "Sin obstáculos el juego es muy fácil.", "pieza": "obstaculo" + sufijo + ".tscn"})
	if out.is_empty():
		var consejo := "Prueba con el botón ▶ de arriba a la derecha (F6 prueba solo este mundo)."
		if cuenta["enemigo"] == 0:
			consejo += " Idea: agrega un Enemigo que camine."
		out.append({"m": "¡Este mundo está listo!", "c": consejo, "listo": true})


func _revisar_pantalla(raiz: Node, tipo: String, out: Array) -> void:
	var botones: Array[Button] = []
	var hay_fondo := false
	var hay_titulo := false
	var textos := ""
	for hijo in raiz.get_children():
		if hijo is ColorRect:
			hay_fondo = true
		elif hijo is Button:
			botones.append(hijo as Button)
		elif hijo is Label:
			hay_titulo = true
			textos += (hijo as Label).text + "\n"
	var lleva_a := func(destino: String) -> bool:
		for b in botones:
			if b.get("destino") == destino:
				return true
		return false
	var tiene_accion := func(accion: String) -> bool:
		for b in botones:
			if b.get("accion") == accion:
				return true
		return false
	if not hay_fondo:
		out.append({"m": "Falta un fondo", "c": "Un color o una imagen hace que la pantalla se vea completa.", "pieza": "fondo.tscn", "props": {"position": Vector2.ZERO}})
	if not hay_titulo:
		out.append({"m": "Falta un título", "c": "Escribe qué pantalla es.", "pieza": "titulo.tscn", "props": {"text": Crear.PANTALLAS.get(tipo, raiz.name), "position": Vector2(40, Crear.tam().y * 0.1)}})
	var inicio := Crear.pantalla_ruta("inicio")
	match tipo:
		"inicio":
			var primero := Crear.pantalla_ruta("dificultad")
			if primero == "":
				primero = Crear.pantalla_ruta("personajes")
			if primero == "":
				var m := Crear.lista("res://mundos/")
				primero = m[0] if m.size() > 0 else ""
			var hay_jugar := false
			for b in botones:
				if b.text.to_lower().contains("jugar"):
					hay_jugar = true
			if not hay_jugar:
				out.append({"m": "Falta el botón Jugar", "c": "Es el botón más importante: empieza el juego.", "pieza": "boton.tscn", "props": {"text": "Jugar", "accion": "ir", "destino": primero}})
			if Crear.pantalla_ruta("tienda") != "" and not lleva_a.call(Crear.pantalla_ruta("tienda")):
				out.append({"m": "Falta un botón para ir a la Tienda", "c": "Así el jugador puede gastar lo que junta.", "pieza": "boton.tscn", "props": {"text": "Tienda", "accion": "ir", "destino": Crear.pantalla_ruta("tienda")}})
		"pausa":
			if not tiene_accion.call("continuar"):
				out.append({"m": "Falta el botón Continuar", "c": "Para volver al juego.", "pieza": "boton.tscn", "props": {"text": "Continuar", "accion": "continuar"}})
		"game_over":
			if not tiene_accion.call("reintentar"):
				out.append({"m": "Falta el botón Reintentar", "c": "Para jugar otra vez el mismo mundo.", "pieza": "boton.tscn", "props": {"text": "Reintentar", "accion": "reintentar"}})
		"resultados":
			if not textos.contains("{puntos}"):
				out.append({"m": "Falta mostrar el puntaje", "c": "Un texto con {puntos} muestra cuánto juntó.", "pieza": "marcador.tscn", "props": {"text": "Puntos: {puntos}", "position": Vector2(110, Crear.tam().y * 0.3)}})
			if not tiene_accion.call("siguiente"):
				out.append({"m": "Falta el botón Siguiente", "c": "Para pasar al siguiente mundo.", "pieza": "boton.tscn", "props": {"text": "Siguiente", "accion": "siguiente"}})
		"tienda":
			if not textos.contains("{monedas}"):
				out.append({"m": "Falta mostrar las monedas", "c": "Un texto con {monedas} muestra lo que tiene para gastar.", "pieza": "marcador.tscn", "props": {"text": "Tienes {monedas}", "position": Vector2(110, Crear.tam().y * 0.25)}})
		"personajes":
			var personajes := Crear.lista("res://personajes/")
			if personajes.is_empty():
				out.append({"m": "Aún no hay personajes", "c": "Agrégalos en la pestaña «Crear juego», sección Personajes.", "hacer": "inicio"})
			for p in personajes:
				if not lleva_a.call(p):
					out.append({"m": "Falta el botón de " + Crear.nombre_de(p), "c": "Al tocarlo se juega con ese personaje.", "pieza": "boton.tscn", "props": {"text": Crear.nombre_de(p), "accion": "personaje", "destino": p}})
		"dificultad":
			for d in [["facil", "Fácil"], ["normal", "Normal"], ["dificil", "Difícil"]]:
				var ya := false
				for b in botones:
					if b.get("accion") == "dificultad" and b.get("valor") == d[0]:
						ya = true
				if not ya:
					out.append({"m": "Falta el botón " + d[1], "c": "Cambia la velocidad del juego.", "pieza": "boton.tscn", "props": {"text": d[1], "accion": "dificultad", "valor": d[0]}})
	if tipo in ["tienda", "resultados", "game_over", "dificultad", "personajes"] and inicio != "" and not lleva_a.call(inicio):
		out.append({"m": "Falta un botón para volver", "c": "Para regresar al inicio.", "pieza": "boton.tscn", "props": {"text": "Volver", "accion": "ir", "destino": inicio, "color": Color("#888888")}})
	for b in botones:
		if b.get("accion") == "ir" and str(b.get("destino")) == "":
			out.append({"m": "El botón «%s» no lleva a ninguna parte" % b.text, "c": "Elige a dónde va en «Lleva a», en Ajustes fáciles.", "elegir": b})
	if out.is_empty():
		out.append({"m": "¡Esta pantalla está completa!", "c": "Puedes mejorarla con una imagen, o probarla con ▶ (F6).", "listo": true})


func refrescar() -> void:
	if _caja == null or not is_visible_in_tree():
		return
	var lista := pendientes()
	var raiz := EditorInterface.get_edited_scene_root()
	var firma := str(raiz.get_instance_id() if raiz != null else 0) + "|" + _mensaje + "|" + ",".join(lista.map(func(p: Dictionary) -> String: return p["m"]))
	if firma == _firma:
		return
	_firma = firma
	for hijo in _caja.get_children():
		hijo.queue_free()
	var cabeza := UI.tarjeta(UI.VERDE)
	var nombre := "Godito"
	if raiz != null:
		nombre += "  ·  " + str(raiz.name)
	cabeza.add_child(UI.titulo(nombre, 20))
	_caja.add_child(cabeza)
	if _mensaje != "":
		var aviso := UI.tarjeta(Color("#fff3b0"))
		var l := UI.texto(_mensaje)
		l.add_theme_color_override("font_color", Color.BLACK)
		aviso.add_child(l)
		_caja.add_child(aviso)
	for p in lista:
		var t := UI.tarjeta(Color(0.23, 0.66, 0.42, 0.18))
		var v := VBoxContainer.new()
		t.add_child(v)
		v.add_child(UI.titulo(p["m"], 17))
		v.add_child(UI.texto(p["c"], 14))
		var fila := HBoxContainer.new()
		if p.has("pieza"):
			var donde := UI.boton("¿Dónde está?", UI.AZUL, 40, 14)
			donde.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			donde.pressed.connect(_mostrar.bind(p))
			fila.add_child(donde)
			var hacer := UI.boton("Hazlo por mí", UI.VERDE, 40, 14)
			hacer.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			hacer.pressed.connect(_hacer.bind(p))
			fila.add_child(hacer)
		elif p.has("elegir"):
			var elegir := UI.boton("Muéstrame", UI.AZUL, 40, 14)
			elegir.pressed.connect(_elegir.bind(p["elegir"]))
			fila.add_child(elegir)
		elif p.has("hacer"):
			var ir := UI.boton("Ir a Crear juego", UI.NARANJA, 40, 14)
			ir.pressed.connect(func() -> void: EditorInterface.set_main_screen_editor("Crear juego"))
			fila.add_child(ir)
		if fila.get_child_count() > 0:
			v.add_child(fila)
		_caja.add_child(t)


func _mostrar(p: Dictionary) -> void:
	var archivo: String = p["pieza"]
	if panel != null:
		panel.call("resaltar", archivo.get_basename())
	decir("Está en el panel «Piezas» (a la izquierda). La marqué en rosado: arrástrala a tu escena o tócala.")


func _hacer(p: Dictionary) -> void:
	if panel == null:
		return
	var props: Dictionary = p.get("props", {})
	var nodo: Node = panel.call("poner", p["pieza"], props)
	if nodo != null:
		decir("¡Listo! Agregué «%s». Puedes moverlo con el mouse y cambiarlo en Ajustes fáciles." % nodo.name)


func _elegir(boton: Node) -> void:
	if not is_instance_valid(boton):
		return
	EditorInterface.get_selection().clear()
	EditorInterface.get_selection().add_node(boton)
	if panel != null:
		panel.call_deferred("resaltar_ajuste", "destino")
	decir("Lo seleccioné. En «Ajustes fáciles» (a la izquierda) elige a dónde lleva en «Lleva a».")
