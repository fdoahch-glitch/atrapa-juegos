@tool
extends ScrollContainer
## Panel "Piezas": fichas grandes para arrastrar a la escena y "Ajustes fáciles" de lo que seleccionas.

const UI := preload("ui.gd")
const Crear := preload("crear.gd")

## Fichas por tipo de escena: [archivo, nombre, color, consejo]
const FICHAS := {
	"2d": [
		["jugador_2d.tscn", "Jugador", "#ff8a3d", "El personaje que controlas."],
		["plataforma_2d.tscn", "Suelo o plataforma", "#5aa64a", "Donde se puede pisar."],
		["moneda_2d.tscn", "Moneda", "#ffd23a", "Se recoge y suma puntos."],
		["obstaculo_2d.tscn", "Obstáculo", "#d94040", "Si lo tocas, pierdes una vida."],
		["enemigo_2d.tscn", "Enemigo", "#7a3fa0", "Camina de un lado a otro."],
		["meta_2d.tscn", "Meta", "#eeeeee", "Al llegar, ganas el mundo."],
	],
	"3d": [
		["jugador_3d.tscn", "Jugador", "#ff8a3d", "El personaje que controlas."],
		["plataforma_3d.tscn", "Suelo o plataforma", "#5aa64a", "Donde se puede pisar."],
		["moneda_3d.tscn", "Moneda", "#ffd23a", "Se recoge y suma puntos."],
		["obstaculo_3d.tscn", "Obstáculo", "#d94040", "Si lo tocas, pierdes una vida."],
		["enemigo_3d.tscn", "Enemigo", "#7a3fa0", "Camina de un lado a otro."],
		["meta_3d.tscn", "Meta", "#eeeeee", "Al llegar, ganas el mundo."],
	],
	"ui": [
		["fondo.tscn", "Fondo", "#bfe3ff", "Color que llena la pantalla."],
		["titulo.tscn", "Título", "#222222", "Un texto grande."],
		["boton.tscn", "Botón", "#ff8a3d", "Lleva a otra pantalla o mundo."],
		["imagen.tscn", "Imagen", "#4a7bd8", "Tu dibujo o foto."],
		["marcador.tscn", "Puntaje", "#3aa86b", "Muestra {puntos} o {monedas}."],
	],
}

const NOMBRES := {
	"velocidad": "Velocidad", "salto": "Fuerza del salto", "gravedad": "Gravedad", "corre_solo": "Corre solo",
	"vista_desde_arriba": "Vista desde arriba", "camara_lo_sigue": "La cámara lo sigue", "color": "Color",
	"dibujo": "Tu dibujo", "tipo": "Qué es", "recorrido": "Cuánto camina", "rapidez": "Rapidez",
	"ancho": "Ancho", "alto": "Alto", "tamano": "Tamaño", "vidas": "Vidas", "camara": "Cámara",
	"nombre_coleccionable": "Nombre de lo que se recoge", "color_cielo": "Color del cielo",
	"recoger_todo_para_ganar": "Hay que recoger todo para ganar", "accion": "Al presionar", "destino": "Lleva a",
	"valor": "Valor", "obstaculos": "Obstáculos", "coleccionables": "Monedas", "longitud": "Distancia a la meta",
	"perseguidor": "Perseguidor", "color_suelo": "Color del suelo", "color_obstaculo": "Color de obstáculos",
	"color_coleccionable": "Color de monedas", "color_jugador": "Color del jugador", "fuerza_salto": "Fuerza del salto",
}

const ACCIONES := {"ir": "Ir a una pantalla o mundo", "continuar": "Seguir jugando (quitar pausa)", "reintentar": "Reintentar el mundo",
	"siguiente": "Siguiente mundo", "salir": "Salir del juego", "personaje": "Elegir este personaje y jugar", "dificultad": "Elegir dificultad"}

var plugin: EditorPlugin
var _caja: VBoxContainer
var _fichas: Dictionary = {}
var _ajustes: VBoxContainer
var _tipo_actual := ""


class Ficha extends Button:
	var ruta := ""

	func _get_drag_data(_pos: Vector2) -> Variant:
		var vista := Label.new()
		vista.text = "  " + text.get_slice("\n", 0) + "  "
		set_drag_preview(vista)
		return {"type": "files", "files": [ruta], "from": self}


func _ready() -> void:
	name = "Piezas"
	horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	_caja = VBoxContainer.new()
	_caja.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_caja.add_theme_constant_override("separation", int(UI.s(10)))
	add_child(_caja)
	refrescar()


func tipo_de_escena() -> String:
	var raiz := EditorInterface.get_edited_scene_root()
	if raiz == null:
		return ""
	if raiz is Control:
		return "ui"
	if raiz is Node3D:
		return "3d"
	return "2d"


func refrescar() -> void:
	if _caja == null:
		return
	for hijo in _caja.get_children():
		hijo.queue_free()
	_fichas.clear()
	_tipo_actual = tipo_de_escena()
	_caja.add_child(UI.titulo("Piezas", 22))
	if _tipo_actual == "":
		_caja.add_child(UI.texto("Abre una pantalla o un mundo desde la pestaña «Crear juego» (arriba, al centro)."))
		return
	if EditorInterface.get_edited_scene_root().get_script() != null and str(EditorInterface.get_edited_scene_root().get_script().resource_path).ends_with("mundo_carriles.gd"):
		_caja.add_child(UI.texto("Este mundo se arma solo. Cámbialo en «Ajustes fáciles», más abajo."))
	else:
		_caja.add_child(UI.texto("Arrastra una pieza a tu escena, o tócala para ponerla."))
		var grilla := GridContainer.new()
		grilla.columns = 2
		grilla.add_theme_constant_override("h_separation", int(UI.s(8)))
		grilla.add_theme_constant_override("v_separation", int(UI.s(8)))
		for f in FICHAS[_tipo_actual]:
			var b := Ficha.new()
			b.ruta = Crear.PIEZAS + f[0]
			b.text = f[1]
			b.tooltip_text = f[3]
			b.custom_minimum_size = Vector2(UI.s(110), UI.s(70))
			b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			b.add_theme_font_size_override("font_size", int(UI.s(16)))
			var color := Color.html(f[2])
			var letra := Color.BLACK if color.get_luminance() > 0.55 else Color.WHITE
			for estado in ["font_color", "font_hover_color", "font_pressed_color"]:
				b.add_theme_color_override(estado, letra)
			b.add_theme_stylebox_override("normal", UI.caja(color))
			b.add_theme_stylebox_override("hover", UI.caja(color.lightened(0.15)))
			b.add_theme_stylebox_override("pressed", UI.caja(color.darkened(0.15)))
			b.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
			var archivo: String = f[0]
			b.pressed.connect(func() -> void: poner(archivo))
			grilla.add_child(b)
			_fichas[archivo] = b
		_caja.add_child(grilla)
	_caja.add_child(HSeparator.new())
	_ajustes = VBoxContainer.new()
	_ajustes.add_theme_constant_override("separation", int(UI.s(6)))
	_caja.add_child(_ajustes)
	mostrar_ajustes()


## Pone una pieza en un lugar visible de la escena.
func poner(archivo: String, propiedades: Dictionary = {}) -> Node:
	var props := propiedades.duplicate()
	var raiz := EditorInterface.get_edited_scene_root()
	if raiz == null:
		return null
	if not props.has("position") and not props.has("transform"):
		if raiz is Node2D:
			props["position"] = _lugar_2d(raiz, archivo)
		elif raiz is Node3D:
			props["position"] = _lugar_3d(raiz)
		elif raiz is Control:
			var t := Crear.tam()
			props["position"] = Vector2(t.x / 2 - 170, t.y * 0.45 + _contar(raiz, "Button") * 130)
	return Crear.agregar_pieza(plugin, archivo, props)


func _contar(raiz: Node, clase: String) -> int:
	var n := 0
	for hijo in raiz.get_children():
		if hijo.is_class(clase):
			n += 1
	return n


func _lugar_2d(raiz: Node, archivo: String) -> Vector2:
	var jugador: Node2D = null
	var suelo_y := Crear.tam().y * 0.78
	var mas_lejos := 300.0
	for hijo in raiz.get_children():
		var h2 := hijo as Node2D
		if h2 == null:
			continue
		var sc := h2.get_script() as Script
		var ruta_script := sc.resource_path if sc != null else ""
		if ruta_script.ends_with("jugador_2d.gd"):
			jugador = h2
		elif ruta_script.ends_with("plataforma_2d.gd"):
			suelo_y = h2.position.y
		elif ruta_script.ends_with("pieza_2d.gd") and h2.get("tipo") != "meta":
			mas_lejos = maxf(mas_lejos, h2.position.x)
	var x := mas_lejos + 250
	if archivo.begins_with("moneda"):
		return Vector2(x, suelo_y - 160)
	if archivo.begins_with("obstaculo"):
		return Vector2(x, suelo_y - 33)
	if archivo.begins_with("enemigo"):
		return Vector2(x, suelo_y - 35)
	if archivo.begins_with("meta"):
		return Vector2(mas_lejos + 600, suelo_y - 61)
	if archivo.begins_with("plataforma"):
		return Vector2(x, suelo_y - 220)
	if jugador != null:
		return jugador.position
	return Vector2(150, suelo_y - 41)


func _lugar_3d(raiz: Node) -> Vector3:
	var z := 0.0
	for hijo in raiz.get_children():
		var h3 := hijo as Node3D
		if h3 != null and h3.get_script() != null and str(h3.get_script().resource_path).ends_with("pieza_3d.gd"):
			z = minf(z, h3.position.z)
	return Vector3(randf_range(-6, 6), 0, z - 6)


## Muestra brevemente dónde está una ficha.
func resaltar(archivo: String) -> void:
	for clave in _fichas:
		var c: String = clave
		if c.begins_with(archivo):
			UI.resaltar(_fichas[clave])
			return


func resaltar_ajuste(propiedad: String) -> void:
	if _ajustes == null:
		return
	for hijo in _ajustes.get_children():
		if hijo.has_meta("propiedad") and hijo.get_meta("propiedad") == propiedad:
			UI.resaltar(hijo)


# ---------------- Ajustes fáciles ----------------

func mostrar_ajustes() -> void:
	if _ajustes == null or not is_instance_valid(_ajustes):
		return
	for hijo in _ajustes.get_children():
		hijo.queue_free()
	var sel := EditorInterface.get_selection().get_selected_nodes()
	var nodo: Node = sel[0] if sel.size() > 0 else EditorInterface.get_edited_scene_root()
	if nodo == null:
		return
	_ajustes.add_child(UI.titulo("Ajustes fáciles: " + str(nodo.name), 18))
	var hay := false
	if nodo is Label or nodo is Button:
		_fila_texto(nodo, "text", "Texto")
		hay = true
	if nodo is ColorRect:
		_fila(nodo, {"name": "color", "type": TYPE_COLOR, "hint": PROPERTY_HINT_NONE, "hint_string": ""})
		hay = true
	if nodo is TextureRect:
		_fila(nodo, {"name": "texture", "type": TYPE_OBJECT, "hint": PROPERTY_HINT_RESOURCE_TYPE, "hint_string": "Texture2D"})
		hay = true
	for p in nodo.get_property_list():
		var uso: int = p["usage"]
		if uso & PROPERTY_USAGE_SCRIPT_VARIABLE and uso & PROPERTY_USAGE_EDITOR:
			_fila(nodo, p)
			hay = true
	if not hay:
		_ajustes.add_child(UI.texto("Esto es un nodo normal de Godot: cámbialo en el Inspector (a la derecha)."))


func _etiqueta(nombre: String) -> Label:
	var l := UI.texto(NOMBRES.get(nombre, nombre.capitalize()), 15)
	l.add_theme_color_override("font_color", Color(1, 0.85, 0.7))
	return l


func _cambiar(nodo: Object, propiedad: String, valor: Variant, unir: bool = false) -> void:
	var ur := plugin.get_undo_redo()
	ur.create_action("Cambiar " + NOMBRES.get(propiedad, propiedad), UndoRedo.MERGE_ENDS if unir else UndoRedo.MERGE_DISABLE)
	ur.add_do_property(nodo, propiedad, valor)
	ur.add_undo_property(nodo, propiedad, nodo.get(propiedad))
	ur.commit_action()


func _contenedor(propiedad: String) -> VBoxContainer:
	var v := VBoxContainer.new()
	v.set_meta("propiedad", propiedad)
	_ajustes.add_child(v)
	return v


func _fila_texto(nodo: Node, propiedad: String, titulo: String) -> void:
	var v := _contenedor(propiedad)
	v.add_child(_etiqueta(titulo))
	var e := LineEdit.new()
	e.text = str(nodo.get(propiedad))
	e.add_theme_font_size_override("font_size", int(UI.s(17)))
	e.text_submitted.connect(func(t: String) -> void: _cambiar(nodo, propiedad, t))
	e.focus_exited.connect(func() -> void:
		if str(nodo.get(propiedad)) != e.text:
			_cambiar(nodo, propiedad, e.text))
	v.add_child(e)


func _fila(nodo: Node, p: Dictionary) -> void:
	var nombre: String = p["name"]
	var tipo: int = p["type"]
	var hint: int = p["hint"]
	var hint_string: String = p["hint_string"]
	var v := _contenedor(nombre)
	v.add_child(_etiqueta(nombre))
	var actual: Variant = nodo.get(nombre)
	match tipo:
		TYPE_BOOL:
			var c := CheckButton.new()
			c.text = "Sí"
			c.button_pressed = bool(actual)
			c.toggled.connect(func(x: bool) -> void: _cambiar(nodo, nombre, x))
			v.add_child(c)
		TYPE_INT, TYPE_FLOAT:
			if hint == PROPERTY_HINT_RANGE:
				var partes := hint_string.split(",")
				var h := HBoxContainer.new()
				var sl := HSlider.new()
				sl.min_value = float(partes[0])
				sl.max_value = float(partes[1])
				sl.step = float(partes[2]) if partes.size() > 2 and partes[2].is_valid_float() else (1.0 if tipo == TYPE_INT else 0.1)
				sl.value = float(actual)
				sl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
				sl.custom_minimum_size = Vector2(0, UI.s(28))
				var num := Label.new()
				num.text = str(actual)
				num.custom_minimum_size = Vector2(UI.s(48), 0)
				sl.value_changed.connect(func(x: float) -> void:
					num.text = str(int(x)) if tipo == TYPE_INT else str(snappedf(x, 0.01))
					_cambiar(nodo, nombre, int(x) if tipo == TYPE_INT else x, true))
				h.add_child(sl)
				h.add_child(num)
				v.add_child(h)
			else:
				var sp := SpinBox.new()
				sp.allow_greater = true
				sp.allow_lesser = true
				sp.step = 1.0 if tipo == TYPE_INT else 0.1
				sp.value = float(actual)
				sp.value_changed.connect(func(x: float) -> void: _cambiar(nodo, nombre, int(x) if tipo == TYPE_INT else x, true))
				v.add_child(sp)
		TYPE_COLOR:
			var cp := ColorPickerButton.new()
			cp.color = actual
			cp.custom_minimum_size = Vector2(0, UI.s(40))
			cp.color_changed.connect(func(x: Color) -> void: _cambiar(nodo, nombre, x, true))
			v.add_child(cp)
		TYPE_VECTOR3:
			var h3 := HBoxContainer.new()
			var vec: Vector3 = actual
			for eje in 3:
				var sp3 := SpinBox.new()
				sp3.min_value = 0.5
				sp3.max_value = 500
				sp3.step = 0.5
				sp3.value = vec[eje]
				sp3.tooltip_text = ["Ancho", "Alto", "Largo"][eje]
				sp3.size_flags_horizontal = Control.SIZE_EXPAND_FILL
				var i := eje
				sp3.value_changed.connect(func(x: float) -> void:
					var nuevo: Vector3 = nodo.get(nombre)
					nuevo[i] = x
					_cambiar(nodo, nombre, nuevo, true))
				h3.add_child(sp3)
			v.add_child(h3)
		TYPE_OBJECT:
			var picker := EditorResourcePicker.new()
			picker.base_type = hint_string if hint_string != "" else "Resource"
			picker.edited_resource = actual
			picker.custom_minimum_size = Vector2(0, UI.s(40))
			picker.resource_changed.connect(func(r: Resource) -> void: _cambiar(nodo, nombre, r))
			v.add_child(picker)
			v.add_child(UI.texto("Arrastra aquí una imagen desde la pestaña Sistema de archivos.", 13))
		TYPE_STRING:
			if hint == PROPERTY_HINT_ENUM:
				var op := OptionButton.new()
				var opciones := hint_string.split(",")
				for o in opciones:
					op.add_item(ACCIONES.get(o, o.capitalize()) if nombre == "accion" else o)
				op.selected = maxi(opciones.find(str(actual)), 0)
				op.custom_minimum_size = Vector2(0, UI.s(40))
				op.item_selected.connect(func(i: int) -> void:
					_cambiar(nodo, nombre, opciones[i])
					mostrar_ajustes.call_deferred())
				v.add_child(op)
			elif hint == PROPERTY_HINT_FILE:
				var op2 := OptionButton.new()
				var rutas := PackedStringArray([""])
				op2.add_item("(ninguna)")
				for carpeta in ["res://pantallas/", "res://mundos/", "res://personajes/"]:
					for r in Crear.lista(carpeta):
						rutas.append(r)
						op2.add_item(Crear.nombre_de(r))
				op2.selected = maxi(rutas.find(str(actual)), 0)
				op2.custom_minimum_size = Vector2(0, UI.s(40))
				op2.item_selected.connect(func(i: int) -> void: _cambiar(nodo, nombre, rutas[i]))
				v.add_child(op2)
			else:
				_ajustes.remove_child(v)
				v.queue_free()
				_fila_texto(nodo, nombre, NOMBRES.get(nombre, nombre.capitalize()))
		_:
			v.add_child(UI.texto("(cámbialo en el Inspector)", 13))
