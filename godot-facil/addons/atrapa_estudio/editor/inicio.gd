@tool
extends ScrollContainer
## Pestaña principal "Crear juego": el asistente para empezar y el tablero de tu juego.

const UI := preload("ui.gd")
const Crear := preload("crear.gd")
const Actualizar := preload("actualizar.gd")

var plugin: EditorPlugin
var _caja: VBoxContainer
var _actualizador: Node
var _estado_actualizacion := ""
var _respuestas := {"genero": "plataformas", "formato": "2d", "vertical": true, "mundos": 2, "personajes": 1}


func _ready() -> void:
	size_flags_horizontal = Control.SIZE_EXPAND_FILL
	size_flags_vertical = Control.SIZE_EXPAND_FILL
	horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	var fondo := StyleBoxFlat.new()
	fondo.bg_color = Color("#2a2433")
	add_theme_stylebox_override("panel", fondo)
	var margen := MarginContainer.new()
	margen.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	for lado in ["left", "right", "top", "bottom"]:
		margen.add_theme_constant_override("margin_" + lado, int(UI.s(28)))
	add_child(margen)
	_actualizador = Actualizar.new()
	add_child(_actualizador)
	_actualizador.connect("aviso", func(t: String) -> void:
		_estado_actualizacion = t
		_avisar(t)
		refrescar())
	_caja = VBoxContainer.new()
	_caja.add_theme_constant_override("separation", int(UI.s(16)))
	margen.add_child(_caja)
	visibility_changed.connect(func() -> void:
		if visible:
			refrescar())
	refrescar()


func refrescar() -> void:
	if _caja == null:
		return
	for hijo in _caja.get_children():
		hijo.queue_free()
	if Crear.configurado():
		_tablero()
	else:
		_asistente()
	_zona_actualizar()


func _zona_actualizar() -> void:
	var fila := HFlowContainer.new()
	fila.add_theme_constant_override("h_separation", int(UI.s(12)))
	var b := UI.boton("Buscar actualización", Color("#6b5b95"), 56, 17)
	b.custom_minimum_size.x = UI.s(240)
	b.tooltip_text = "Revisa en internet si hay una versión nueva de Crear juego y la instala."
	b.pressed.connect(func() -> void: _actualizador.call("buscar"))
	fila.add_child(b)
	var t := UI.texto("Versión %s. %s" % [Actualizar.version_actual(), _estado_actualizacion], 15)
	t.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	t.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	fila.add_child(t)
	_caja.add_child(HSeparator.new())
	_caja.add_child(fila)


# ---------- Asistente para empezar ----------

func _pregunta(texto: String, clave: String, opciones: Array) -> void:
	_caja.add_child(UI.titulo(texto, 22, Color("#ffd2ad")))
	var fila := HFlowContainer.new()
	fila.add_theme_constant_override("h_separation", int(UI.s(10)))
	fila.add_theme_constant_override("v_separation", int(UI.s(10)))
	for o in opciones:
		var elegido: bool = _respuestas[clave] == o[0]
		var b := UI.boton(o[1], UI.NARANJA if elegido else Color(1, 1, 1, 0.12), 64, 19)
		b.custom_minimum_size.x = UI.s(170)
		if o.size() > 2:
			b.tooltip_text = o[2]
		var valor: Variant = o[0]
		b.pressed.connect(func() -> void:
			_respuestas[clave] = valor
			refrescar())
		fila.add_child(b)
	_caja.add_child(fila)


func _asistente() -> void:
	_caja.add_child(UI.titulo("¡Hola! Vamos a crear tu videojuego", 34))
	_caja.add_child(UI.texto("Responde estas preguntas y pulsa el botón verde. Después Godito te va guiando paso a paso.", 17))
	_pregunta("¿Qué juego quieres crear?", "genero", [["carreras", "Carreras"], ["plataformas", "Plataformas"], ["aventura", "Aventura"], ["otro", "Otro"]])
	_pregunta("¿Cómo se verá?", "formato", [["2d", "2D", "Plano, como un dibujo"], ["3d", "3D", "Con profundidad, como un mundo de verdad"], ["carriles", "Carriles 2.5D", "Corre solo por 3 carriles (se arma solo)"]])
	_pregunta("¿Pantalla?", "vertical", [[true, "Vertical (teléfono)"], [false, "Horizontal (PC o tablet)"]])
	_pregunta("¿Cuántos mundos?", "mundos", [[1, "1"], [2, "2"], [3, "3"], [5, "5"]])
	if _respuestas["formato"] != "carriles":
		_pregunta("¿Cuántos personajes para elegir?", "personajes", [[1, "Solo 1"], [2, "2"], [3, "3"], [5, "5"]])
	var crear := UI.boton("¡Crear mi juego!", UI.VERDE, 80, 26)
	crear.pressed.connect(_crear_juego)
	_caja.add_child(crear)
	_caja.add_child(UI.texto("Todo lo que se crea son escenas normales de Godot: después puedes usar todas las herramientas de Godot con ellas.", 14))


func _crear_juego() -> void:
	Crear.crear_juego(_respuestas["genero"], _respuestas["formato"], _respuestas["vertical"], _respuestas["mundos"], _respuestas["personajes"])
	refrescar()
	_avisar("¡Tu juego está creado! Ya tiene portada, mundos, pausa y Game Over. Pulsa «Jugar mi juego» para probarlo.")


# ---------- Tablero del juego ----------

func _tablero() -> void:
	var nombre := str(ProjectSettings.get_setting("application/config/name", "Mi juego"))
	var cabeza := HBoxContainer.new()
	var titulo := LineEdit.new()
	titulo.text = nombre
	titulo.tooltip_text = "Nombre de tu juego"
	titulo.add_theme_font_size_override("font_size", int(UI.s(30)))
	titulo.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	titulo.text_submitted.connect(func(t: String) -> void:
		ProjectSettings.set_setting("application/config/name", t)
		ProjectSettings.save())
	cabeza.add_child(titulo)
	_caja.add_child(cabeza)

	var acciones := HFlowContainer.new()
	acciones.add_theme_constant_override("h_separation", int(UI.s(10)))
	acciones.add_theme_constant_override("v_separation", int(UI.s(10)))
	var jugar := UI.boton("▶  Jugar mi juego", UI.VERDE, 70, 22)
	jugar.pressed.connect(func() -> void: EditorInterface.play_main_scene())
	var probar := UI.boton("▶  Probar lo que estoy editando", UI.AZUL, 70, 20)
	probar.pressed.connect(func() -> void: EditorInterface.play_current_scene())
	var parar := UI.boton("■  Detener", Color("#888888"), 70, 20)
	parar.pressed.connect(func() -> void: EditorInterface.stop_playing_scene())
	var publicar := UI.boton("Publicar mi juego", UI.NARANJA, 70, 20)
	publicar.pressed.connect(_publicar)
	for b in [jugar, probar, parar, publicar]:
		b.custom_minimum_size.x = UI.s(220)
		acciones.add_child(b)
	_caja.add_child(acciones)

	_seccion("Pantallas", "res://pantallas/", "Botones y menús: portada, pausa, Game Over…", _menu_pantallas())
	_seccion("Mundos", "res://mundos/", "Donde se juega. Arrastra piezas desde el panel «Piezas».", _boton_agregar("+ Agregar mundo", _agregar_mundo))
	if Crear.formato() != "carriles":
		_seccion("Personajes", "res://personajes/", "Con quién se puede jugar. Cambia su color o pon tu dibujo.", _boton_agregar("+ Agregar personaje", _agregar_personaje))

	var ayuda := UI.tarjeta(Color(1, 1, 1, 0.06))
	var t := UI.texto("¿Quieres más poder? Arriba están las pestañas normales de Godot: 2D, 3D, Script y AssetLib. Todo lo que creas aquí funciona ahí, sin límites.", 15)
	ayuda.add_child(t)
	_caja.add_child(ayuda)


func _seccion(titulo: String, carpeta: String, ayuda: String, agregar: Control) -> void:
	_caja.add_child(UI.titulo(titulo, 26, Color("#ffd2ad")))
	_caja.add_child(UI.texto(ayuda, 15))
	var fila := HFlowContainer.new()
	fila.add_theme_constant_override("h_separation", int(UI.s(12)))
	fila.add_theme_constant_override("v_separation", int(UI.s(12)))
	var colores := {"Pantallas": UI.AZUL, "Mundos": UI.VERDE, "Personajes": UI.NARANJA}
	for ruta in Crear.lista(carpeta):
		var b := UI.boton(Crear.nombre_de(ruta), colores.get(titulo, UI.AZUL), 90, 20)
		b.custom_minimum_size.x = UI.s(190)
		b.tooltip_text = "Abrir " + ruta
		var r: String = ruta
		b.pressed.connect(func() -> void: Crear.abrir(r))
		fila.add_child(b)
	fila.add_child(agregar)
	_caja.add_child(fila)


func _boton_agregar(texto: String, accion: Callable) -> Button:
	var b := UI.boton(texto, Color(1, 1, 1, 0.15), 90, 18)
	b.custom_minimum_size.x = UI.s(190)
	b.pressed.connect(accion)
	return b


func _menu_pantallas() -> Control:
	var m := MenuButton.new()
	m.text = "+ Agregar pantalla"
	m.flat = false
	m.custom_minimum_size = Vector2(UI.s(190), UI.s(90))
	m.add_theme_font_size_override("font_size", int(UI.s(18)))
	m.add_theme_stylebox_override("normal", UI.caja(Color(1, 1, 1, 0.15)))
	var claves := []
	for tipo in Crear.PANTALLAS:
		if Crear.pantalla_ruta(tipo) == "":
			claves.append(tipo)
			m.get_popup().add_item(Crear.PANTALLAS[tipo])
	if claves.is_empty():
		m.get_popup().add_item("(ya tienes todas)")
		m.get_popup().set_item_disabled(0, true)
	m.get_popup().id_pressed.connect(func(id: int) -> void:
		if id < claves.size():
			var ruta := Crear.crear_pantalla(claves[id])
			EditorInterface.get_resource_filesystem().scan()
			Crear.abrir(ruta)
			_avisar("Creé la pantalla. Godito (a la derecha) te dice qué ponerle."))
	return m


func _agregar_mundo() -> void:
	var n := Crear.lista("res://mundos/").size() + 1
	var ruta := Crear.crear_mundo(n, str(ProjectSettings.get_setting("atrapa_juegos/genero", "")) == "carreras")
	EditorInterface.get_resource_filesystem().scan()
	Crear.abrir(ruta)
	_avisar("Creé el mundo %d con suelo, jugador, monedas, obstáculos y meta. Muévelos o agrega más piezas." % n)


func _agregar_personaje() -> void:
	var n := Crear.lista("res://personajes/").size()
	var ruta := Crear.crear_personaje("Personaje %d" % (n + 1), Color.html(Crear.COLORES[n % Crear.COLORES.size()]))
	EditorInterface.get_resource_filesystem().scan()
	if Crear.pantalla_ruta("personajes") == "":
		Crear.crear_pantalla("personajes")
	Crear.abrir(ruta)
	_avisar("Creé un personaje. Cámbiale el color o pon tu dibujo en «Ajustes fáciles». Para renombrarlo, cambia el nombre del archivo en Sistema de archivos.")
	refrescar()


func _avisar(texto: String) -> void:
	if plugin != null and plugin.has_method("decir"):
		plugin.call("decir", texto)


func _publicar() -> void:
	var d := AcceptDialog.new()
	d.title = "Publicar mi juego"
	d.dialog_text = "1. Arriba, abre el menú Proyecto → Exportar…\n2. Pulsa «Añadir…» y elige Android, Windows, Web, etc.\n3. La primera vez Godot te pide descargar las «plantillas de exportación»: acepta.\n4. Pulsa «Exportar proyecto» y elige dónde guardarlo.\n\nPara Android también necesitas Android SDK (Godot te avisa qué falta)."
	EditorInterface.get_base_control().add_child(d)
	d.confirmed.connect(d.queue_free)
	d.canceled.connect(d.queue_free)
	d.popup_centered()
