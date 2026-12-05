@tool
extends RefCounted
## Funciones que crean el juego: pantallas, mundos y personajes como escenas normales de Godot.

const J := "res://addons/atrapa_estudio/juego/"
const PIEZAS := "res://addons/atrapa_estudio/piezas/"

const PANTALLAS := {
	"inicio": "Inicio",
	"dificultad": "Elegir dificultad",
	"personajes": "Elegir personaje",
	"tienda": "Tienda",
	"pausa": "Pausa",
	"game_over": "Game Over",
	"resultados": "Resultados",
}

const COLORES := ["#ff8a3d", "#3aa86b", "#4a7bd8", "#c34fd1", "#e2c12b", "#e0475b"]


static func formato() -> String:
	return str(ProjectSettings.get_setting("atrapa_juegos/formato", ""))


static func configurado() -> bool:
	return formato() != ""


static func tam() -> Vector2:
	return Vector2(ProjectSettings.get_setting("display/window/size/viewport_width", 720),
		ProjectSettings.get_setting("display/window/size/viewport_height", 1280))


static func configurar(genero: String, nuevo_formato: String, vertical: bool) -> void:
	ProjectSettings.set_setting("atrapa_juegos/genero", genero)
	ProjectSettings.set_setting("atrapa_juegos/formato", nuevo_formato)
	ProjectSettings.set_setting("display/window/size/viewport_width", 720 if vertical else 1280)
	ProjectSettings.set_setting("display/window/size/viewport_height", 1280 if vertical else 720)
	ProjectSettings.set_setting("display/window/size/window_width_override", 450 if vertical else 1120)
	ProjectSettings.set_setting("display/window/size/window_height_override", 800 if vertical else 630)
	ProjectSettings.set_setting("display/window/stretch/mode", "canvas_items")
	ProjectSettings.set_setting("display/window/handheld/orientation", 1 if vertical else 0)
	ProjectSettings.set_setting("application/run/main_scene", "res://pantallas/inicio.tscn")
	if not ProjectSettings.has_setting("autoload/Juego"):
		ProjectSettings.set_setting("autoload/Juego", "*" + J + "juego.gd")
	ProjectSettings.save()


static func lista(carpeta: String) -> PackedStringArray:
	var out := PackedStringArray()
	var dir := DirAccess.open(carpeta)
	if dir == null:
		return out
	for archivo in dir.get_files():
		var nombre: String = archivo
		if nombre.ends_with(".tscn"):
			out.append(carpeta + nombre)
	out.sort()
	return out


static func pantalla_ruta(tipo: String) -> String:
	var ruta := "res://pantallas/" + tipo + ".tscn"
	return ruta if FileAccess.file_exists(ruta) else ""


static func nombre_de(ruta: String) -> String:
	var base := ruta.get_file().get_basename()
	if PANTALLAS.has(base):
		return PANTALLAS[base]
	return base.replace("_", " ").capitalize()


static func slug(texto: String) -> String:
	var t := texto.to_lower().strip_edges()
	for par in [["á", "a"], ["é", "e"], ["í", "i"], ["ó", "o"], ["ú", "u"], ["ñ", "n"], ["ü", "u"]]:
		t = t.replace(par[0], par[1])
	var out := ""
	for c in t:
		out += c if (c >= "a" and c <= "z") or (c >= "0" and c <= "9") else "_"
	while out.contains("__"):
		out = out.replace("__", "_")
	out = out.trim_prefix("_").trim_suffix("_")
	return out if out != "" else "escena"


static func libre(carpeta: String, base: String) -> String:
	var ruta := carpeta + base + ".tscn"
	var i := 2
	while FileAccess.file_exists(ruta):
		ruta = carpeta + base + "_" + str(i) + ".tscn"
		i += 1
	return ruta


static func _col(c: Color) -> String:
	return "Color(%.3f, %.3f, %.3f, %.3f)" % [c.r, c.g, c.b, c.a]


static func _txt(s: String) -> String:
	return "\"" + s.replace("\\", "\\\\").replace("\"", "\\\"") + "\""


static func _guardar(ruta: String, texto: String) -> void:
	DirAccess.make_dir_recursive_absolute(ruta.get_base_dir())
	var f := FileAccess.open(ruta, FileAccess.WRITE)
	f.store_string(texto)
	f.close()
	EditorInterface.get_resource_filesystem().update_file(ruta)


## Escribe una escena con recursos externos (piezas) y nodos.
class Escena:
	const CARPETA := "res://addons/atrapa_estudio/piezas/"
	var ext: Array[String] = []
	var nodos: Array[String] = []

	func pieza(archivo: String) -> String:
		var ruta := CARPETA + archivo
		var id := "%d_%s" % [ext.size() + 1, archivo.get_basename()]
		for linea in ext:
			if linea.contains("\"" + ruta + "\""):
				return linea.get_slice("id=\"", 1).get_slice("\"", 0)
		ext.append("[ext_resource type=\"PackedScene\" path=\"%s\" id=\"%s\"]" % [ruta, id])
		return id

	func agregar_script(ruta: String) -> String:
		var id := "%d_script" % (ext.size() + 1)
		ext.append("[ext_resource type=\"Script\" path=\"%s\" id=\"%s\"]" % [ruta, id])
		return id

	func nodo(texto: String) -> void:
		nodos.append(texto)

	func texto() -> String:
		return "[gd_scene load_steps=%d format=3]\n\n%s\n\n%s\n" % [ext.size() + 1, "\n\n".join(ext), "\n\n".join(nodos)]


const LLENA := "layout_mode = 3\nanchors_preset = 15\nanchor_right = 1.0\nanchor_bottom = 1.0\ngrow_horizontal = 2\ngrow_vertical = 2"


static func crear_pantalla(tipo: String) -> String:
	var ruta := "res://pantallas/" + tipo + ".tscn"
	if FileAccess.file_exists(ruta):
		return ruta
	var t := tam()
	var e := Escena.new()
	var fondo := e.pieza("fondo.tscn")
	var titulo := e.pieza("titulo.tscn")
	e.nodo("[node name=%s type=\"Control\"]\n%s" % [_txt(PANTALLAS.get(tipo, tipo)), LLENA])
	var color_fondo := Color(0, 0, 0, 0.6) if tipo == "pausa" else Color("#bfe3ff")
	e.nodo("[node name=\"Fondo\" parent=\".\" instance=ExtResource(\"%s\")]\nlayout_mode = 1\ncolor = %s" % [fondo, _col(color_fondo)])
	var color_titulo := Color.WHITE if tipo == "pausa" else Color("#222222")
	e.nodo("[node name=\"Titulo\" parent=\".\" instance=ExtResource(\"%s\")]\noffset_left = 40.0\noffset_top = %.1f\noffset_right = %.1f\noffset_bottom = %.1f\ntheme_override_colors/font_color = %s\ntext = %s" % [
		titulo, t.y * 0.1, t.x - 40, t.y * 0.1 + 140, _col(color_titulo), _txt(PANTALLAS.get(tipo, tipo))])
	_guardar(ruta, e.texto())
	return ruta


## Agrega un botón a una pantalla ya guardada (se usa al crear el juego).
static func boton_en_texto(ruta: String, texto: String, accion: String, destino: String, y: float) -> void:
	var f := FileAccess.open(ruta, FileAccess.READ)
	if f == null:
		return
	var contenido := f.get_as_text()
	f.close()
	var t := tam()
	var id := "99_boton"
	if not contenido.contains("id=\"" + id + "\""):
		var ext := "[ext_resource type=\"PackedScene\" path=\"%sboton.tscn\" id=\"%s\"]" % [PIEZAS, id]
		var pos := contenido.find("\n[node ")
		contenido = contenido.substr(0, pos) + "\n" + ext + "\n" + contenido.substr(pos)
	contenido += "\n[node name=%s parent=\".\" instance=ExtResource(\"%s\")]\noffset_left = %.1f\noffset_top = %.1f\noffset_right = %.1f\noffset_bottom = %.1f\ntext = %s\naccion = %s\n" % [
		_txt("Boton " + texto), id, t.x / 2 - 170, y, t.x / 2 + 170, y + 110, _txt(texto), _txt(accion)]
	if destino != "":
		contenido += "destino = %s\n" % _txt(destino)
	_guardar(ruta, contenido)


static func _pos2(v: Vector2) -> String:
	return "position = Vector2(%.1f, %.1f)" % [v.x, v.y]


static func _pos3(v: Vector3) -> String:
	return "transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, %.2f, %.2f, %.2f)" % [v.x, v.y, v.z]


static func crear_mundo(numero: int, corre_solo: bool) -> String:
	var ruta := libre("res://mundos/", "mundo_%d" % numero)
	var e := Escena.new()
	var nombre := _txt("Mundo %d" % numero)
	var rng := RandomNumberGenerator.new()
	rng.seed = numero
	match formato():
		"carriles":
			var s := e.agregar_script(J + "mundo_carriles.gd")
			e.nodo("[node name=%s type=\"Node3D\"]\nscript = ExtResource(\"%s\")\nvelocidad = %.1f\nobstaculos = %d\nsemilla = %d" % [nombre, s, 12.0 + numero, 20 + numero * 5, numero])
		"3d":
			var s := e.agregar_script(J + "mundo_3d.gd")
			var suelo := e.pieza("plataforma_3d.tscn")
			var jugador := e.pieza("jugador_3d.tscn")
			var meta := e.pieza("meta_3d.tscn")
			var moneda := e.pieza("moneda_3d.tscn")
			var obst := e.pieza("obstaculo_3d.tscn")
			e.nodo("[node name=%s type=\"Node3D\"]\nscript = ExtResource(\"%s\")" % [nombre, s])
			e.nodo("[node name=\"Suelo\" parent=\".\" instance=ExtResource(\"%s\")]\n%s\ntamano = Vector3(30, 1, 70)" % [suelo, _pos3(Vector3(0, -0.5, -30))])
			e.nodo("[node name=\"Jugador\" parent=\".\" instance=ExtResource(\"%s\")]\n%s\ncorre_solo = %s" % [jugador, _pos3(Vector3(0, 1, 0)), str(corre_solo).to_lower()])
			e.nodo("[node name=\"Meta\" parent=\".\" instance=ExtResource(\"%s\")]\n%s" % [meta, _pos3(Vector3(0, 0, -60))])
			for i in 8:
				e.nodo("[node name=\"Moneda%d\" parent=\".\" instance=ExtResource(\"%s\")]\n%s" % [i + 1, moneda, _pos3(Vector3(rng.randf_range(-10, 10), 0, -6.0 - i * 6.5))])
			for i in 3 + numero:
				e.nodo("[node name=\"Obstaculo%d\" parent=\".\" instance=ExtResource(\"%s\")]\n%s" % [i + 1, obst, _pos3(Vector3(rng.randf_range(-10, 10), 0, -10.0 - i * 9.0))])
		_:
			var t := tam()
			var y := t.y * 0.78
			var s := e.agregar_script(J + "mundo_2d.gd")
			var suelo := e.pieza("plataforma_2d.tscn")
			var jugador := e.pieza("jugador_2d.tscn")
			var meta := e.pieza("meta_2d.tscn")
			var moneda := e.pieza("moneda_2d.tscn")
			var obst := e.pieza("obstaculo_2d.tscn")
			var largo := 3200.0 + numero * 800.0
			e.nodo("[node name=%s type=\"Node2D\"]\nscript = ExtResource(\"%s\")" % [nombre, s])
			e.nodo("[node name=\"Suelo\" parent=\".\" instance=ExtResource(\"%s\")]\n%s\nancho = %.1f\nalto = 300.0" % [suelo, _pos2(Vector2(-300, y)), largo + 600])
			e.nodo("[node name=\"Jugador\" parent=\".\" instance=ExtResource(\"%s\")]\n%s\ncorre_solo = %s" % [jugador, _pos2(Vector2(150, y - 41)), str(corre_solo).to_lower()])
			e.nodo("[node name=\"Meta\" parent=\".\" instance=ExtResource(\"%s\")]\n%s" % [meta, _pos2(Vector2(largo, y - 61))])
			for i in 10:
				e.nodo("[node name=\"Moneda%d\" parent=\".\" instance=ExtResource(\"%s\")]\n%s" % [i + 1, moneda, _pos2(Vector2(450 + i * (largo - 600) / 10.0, y - rng.randf_range(90, 280)))])
			for i in 4 + numero * 2:
				e.nodo("[node name=\"Obstaculo%d\" parent=\".\" instance=ExtResource(\"%s\")]\n%s" % [i + 1, obst, _pos2(Vector2(700 + i * (largo - 900) / float(4 + numero * 2), y - 33))])
	_guardar(ruta, e.texto())
	return ruta


static func crear_personaje(nombre: String, color: Color) -> String:
	var ruta := libre("res://personajes/", slug(nombre))
	var base := "jugador_3d.tscn" if formato() == "3d" else "jugador_2d.tscn"
	var texto := "[gd_scene load_steps=2 format=3]\n\n[ext_resource type=\"PackedScene\" path=\"%s%s\" id=\"1_base\"]\n\n[node name=%s instance=ExtResource(\"1_base\")]\ncolor = %s\n" % [PIEZAS, base, _txt(nombre), _col(color)]
	_guardar(ruta, texto)
	return ruta


## Crea el juego completo a partir de las respuestas del asistente.
static func crear_juego(genero: String, nuevo_formato: String, vertical: bool, n_mundos: int, n_personajes: int) -> void:
	configurar(genero, nuevo_formato, vertical)
	var corre := genero == "carreras"
	var mundos: Array[String] = []
	for i in n_mundos:
		mundos.append(crear_mundo(i + 1, corre))
	if n_personajes > 1 and nuevo_formato != "carriles":
		var pantalla_pers := crear_pantalla("personajes")
		var alto := tam().y
		for i in n_personajes:
			var nombre := "Personaje %d" % (i + 1)
			var ruta_p := crear_personaje(nombre, Color.html(COLORES[i % COLORES.size()]))
			boton_en_texto(pantalla_pers, nombre, "personaje", ruta_p, alto * 0.3 + i * 130)
	var inicio := crear_pantalla("inicio")
	var t := tam()
	var destino := "res://pantallas/personajes.tscn" if FileAccess.file_exists("res://pantallas/personajes.tscn") else mundos[0]
	boton_en_texto(inicio, "Jugar", "ir", destino, t.y * 0.55)
	var pausa := crear_pantalla("pausa")
	boton_en_texto(pausa, "Continuar", "continuar", "", t.y * 0.45)
	boton_en_texto(pausa, "Salir al inicio", "ir", inicio, t.y * 0.45 + 140)
	var fin := crear_pantalla("game_over")
	boton_en_texto(fin, "Reintentar", "reintentar", "", t.y * 0.45)
	boton_en_texto(fin, "Volver al inicio", "ir", inicio, t.y * 0.45 + 140)
	EditorInterface.get_resource_filesystem().scan()


## Agrega una pieza a la escena abierta, con deshacer (Ctrl+Z).
static func agregar_pieza(plugin: EditorPlugin, archivo: String, propiedades: Dictionary = {}) -> Node:
	var raiz := EditorInterface.get_edited_scene_root()
	if raiz == null:
		return null
	var escena: PackedScene = load(PIEZAS + archivo)
	var nodo := escena.instantiate(PackedScene.GEN_EDIT_STATE_INSTANCE)
	for clave in propiedades:
		nodo.set(clave, propiedades[clave])
	var ur := plugin.get_undo_redo()
	ur.create_action("Agregar " + nodo.name)
	ur.add_do_method(raiz, "add_child", nodo, true)
	ur.add_do_method(nodo, "set_owner", raiz)
	ur.add_do_reference(nodo)
	ur.add_undo_method(raiz, "remove_child", nodo)
	ur.commit_action()
	EditorInterface.get_selection().clear()
	EditorInterface.get_selection().add_node(nodo)
	return nodo


## Abre una escena y muestra el editor que le corresponde (2D o 3D).
static func abrir(ruta: String) -> void:
	EditorInterface.open_scene_from_path(ruta)
	var raiz := EditorInterface.get_edited_scene_root()
	EditorInterface.set_main_screen_editor("3D" if raiz is Node3D else "2D")
