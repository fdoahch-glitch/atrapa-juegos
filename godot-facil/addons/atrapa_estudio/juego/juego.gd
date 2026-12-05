extends Node
## Estado global del juego. Es un "autoload": en todo el juego se llama Juego.
## Lo agrega el complemento "Crear juego". Puedes leerlo y cambiarlo con libertad.

const CARPETA_PANTALLAS := "res://pantallas/"
const CARPETA_MUNDOS := "res://mundos/"
const CARPETA_PERSONAJES := "res://personajes/"
const DIFICULTADES := {"facil": 0.8, "normal": 1.0, "dificil": 1.3}

var personaje := "" ## Escena del personaje elegido ("" = el que está puesto en el mundo).
var dificultad := 1.0
var puntos := 0
var monedas := 0
var vidas := 3
var mundo_actual := 0
var _capa_pausa: CanvasLayer = null


## Lista las escenas de una carpeta, ordenadas por nombre.
func lista(carpeta: String) -> PackedStringArray:
	var out := PackedStringArray()
	var dir := DirAccess.open(carpeta)
	if dir == null:
		return out
	for archivo in dir.get_files():
		var nombre: String = archivo.trim_suffix(".remap")
		if nombre.ends_with(".tscn") and not out.has(carpeta + nombre):
			out.append(carpeta + nombre)
	out.sort()
	return out


func mundos() -> PackedStringArray:
	return lista(CARPETA_MUNDOS)


## Ruta de una pantalla por su nombre de archivo (inicio, pausa, game_over...). "" si no existe.
func pantalla(nombre: String) -> String:
	var ruta := CARPETA_PANTALLAS + nombre + ".tscn"
	if ResourceLoader.exists(ruta):
		return ruta
	return ""


func ir(ruta: String) -> void:
	_quitar_pausa()
	if ruta == "":
		return
	var i := mundos().find(ruta)
	if i >= 0:
		mundo_actual = i
		puntos = 0
	get_tree().change_scene_to_file(ruta)


func primer_mundo() -> String:
	var lista_mundos := mundos()
	if lista_mundos.size() > 0:
		return lista_mundos[0]
	return pantalla("inicio")


func elegir_personaje(ruta: String) -> void:
	personaje = ruta
	ir(primer_mundo())


func elegir_dificultad(nombre: String) -> void:
	dificultad = DIFICULTADES.get(nombre, 1.0)
	if pantalla("personajes") != "":
		ir(pantalla("personajes"))
	else:
		ir(primer_mundo())


func pausar() -> void:
	var ruta := pantalla("pausa")
	if ruta == "" or _capa_pausa != null:
		return
	_capa_pausa = CanvasLayer.new()
	_capa_pausa.layer = 10
	_capa_pausa.process_mode = Node.PROCESS_MODE_ALWAYS
	var escena: PackedScene = load(ruta)
	_capa_pausa.add_child(escena.instantiate())
	get_tree().root.add_child(_capa_pausa)
	get_tree().paused = true


func continuar() -> void:
	_quitar_pausa()


func _quitar_pausa() -> void:
	get_tree().paused = false
	if _capa_pausa != null:
		_capa_pausa.queue_free()
		_capa_pausa = null


func reintentar() -> void:
	var lista_mundos := mundos()
	if mundo_actual < lista_mundos.size():
		ir(lista_mundos[mundo_actual])
	else:
		ir(pantalla("inicio"))


func siguiente_mundo() -> void:
	var lista_mundos := mundos()
	if mundo_actual + 1 < lista_mundos.size():
		ir(lista_mundos[mundo_actual + 1])
	else:
		ir(pantalla("inicio"))


## Lo llama la meta cuando el jugador llega.
func ganar() -> void:
	if pantalla("resultados") != "":
		ir(pantalla("resultados"))
	else:
		siguiente_mundo()


## Lo llama el jugador cuando se acaban las vidas.
func perder() -> void:
	if pantalla("game_over") != "":
		ir(pantalla("game_over"))
	else:
		reintentar()


func recoger(cantidad: int = 1) -> void:
	puntos += cantidad
	monedas += cantidad


func golpe() -> void:
	vidas -= 1
	if vidas <= 0:
		perder()


## Crea el marcador (puntos y vidas) y el botón de pausa. Devuelve el texto del marcador.
func crear_hud(mundo: Node) -> Label:
	var capa := CanvasLayer.new()
	mundo.add_child(capa)
	var marcador := Label.new()
	marcador.position = Vector2(24, 20)
	marcador.add_theme_font_size_override("font_size", 40)
	marcador.add_theme_color_override("font_color", Color.WHITE)
	marcador.add_theme_color_override("font_outline_color", Color.BLACK)
	marcador.add_theme_constant_override("outline_size", 8)
	capa.add_child(marcador)
	if pantalla("pausa") != "":
		var boton := Button.new()
		boton.text = " II "
		boton.add_theme_font_size_override("font_size", 40)
		boton.anchor_left = 1.0
		boton.anchor_right = 1.0
		boton.offset_left = -110
		boton.offset_top = 16
		boton.offset_right = -16
		boton.offset_bottom = 96
		boton.pressed.connect(pausar)
		capa.add_child(boton)
	return marcador


## Si se eligió otro personaje, lo pone en el lugar del jugador del mundo.
func cambiar_personaje(mundo: Node) -> void:
	if personaje == "" or not ResourceLoader.exists(personaje):
		return
	var actual := mundo.get_tree().get_first_node_in_group("jugador")
	if actual == null:
		return
	var escena: PackedScene = load(personaje)
	var nuevo := escena.instantiate()
	actual.get_parent().add_child(nuevo)
	var nuevo_2d := nuevo as Node2D
	var actual_2d := actual as Node2D
	var nuevo_3d := nuevo as Node3D
	var actual_3d := actual as Node3D
	if nuevo_2d != null and actual_2d != null:
		nuevo_2d.global_position = actual_2d.global_position
	elif nuevo_3d != null and actual_3d != null:
		nuevo_3d.global_transform = actual_3d.global_transform
	actual.queue_free()
