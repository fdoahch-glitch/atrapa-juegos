extends Node
## Estado global del juego. Es un "autoload": está disponible en todo el juego como Juego.
## Creado con Atrapa Juegos Studio. Puedes editarlo con total libertad.

const MUNDOS := [%MUNDOS%]
const PERSONAJES := [
	%PERSONAJES%
]
const PANTALLA_INICIO := %INICIO%
const PANTALLA_PERSONAJES := %PERSONAJES_PANTALLA%
const PANTALLA_PAUSA := %PAUSA%
const PANTALLA_GAMEOVER := %GAMEOVER%
const PANTALLA_RESULTADOS := %RESULTADOS%
const DIFICULTADES := {"facil": 0.8, "normal": 1.0, "dificil": 1.3}

var personaje := 0
var dificultad := 1.0
var puntos := 0
var monedas := 0
var vidas := 0
var mundo_actual := 0
var _capa_pausa: CanvasLayer = null


func ir(ruta: String) -> void:
	_quitar_pausa()
	if ruta == "":
		return
	var i := MUNDOS.find(ruta)
	if i >= 0:
		mundo_actual = i
		puntos = 0
	get_tree().change_scene_to_file(ruta)


func primer_mundo() -> String:
	if MUNDOS.size() > 0:
		return MUNDOS[0]
	return PANTALLA_INICIO


func color_personaje() -> Color:
	if personaje >= 0 and personaje < PERSONAJES.size():
		return PERSONAJES[personaje]["color"]
	return Color(1, 0.54, 0.24)


func nombre_personaje() -> String:
	if personaje >= 0 and personaje < PERSONAJES.size():
		return PERSONAJES[personaje]["nombre"]
	return "Jugador"


func elegir_personaje(indice: int) -> void:
	personaje = indice
	ir(primer_mundo())


func elegir_dificultad(nombre: String) -> void:
	dificultad = DIFICULTADES.get(nombre, 1.0)
	if PANTALLA_PERSONAJES != "":
		ir(PANTALLA_PERSONAJES)
	else:
		ir(primer_mundo())


func pausar() -> void:
	if PANTALLA_PAUSA == "" or _capa_pausa != null:
		return
	_capa_pausa = CanvasLayer.new()
	_capa_pausa.layer = 10
	_capa_pausa.process_mode = Node.PROCESS_MODE_ALWAYS
	var escena: PackedScene = load(PANTALLA_PAUSA)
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
	if MUNDOS.size() > 0:
		ir(MUNDOS[mundo_actual])
	else:
		ir(PANTALLA_INICIO)


func siguiente_mundo() -> void:
	if mundo_actual + 1 < MUNDOS.size():
		ir(MUNDOS[mundo_actual + 1])
	else:
		ir(PANTALLA_INICIO)


## Lo llama el mundo cuando el jugador llega a la meta.
func ganar() -> void:
	if PANTALLA_RESULTADOS != "":
		ir(PANTALLA_RESULTADOS)
	else:
		siguiente_mundo()


## Lo llama el mundo cuando se acaban las vidas.
func perder() -> void:
	if PANTALLA_GAMEOVER != "":
		ir(PANTALLA_GAMEOVER)
	else:
		reintentar()


func recoger(cantidad: int = 1) -> void:
	puntos += cantidad
	monedas += cantidad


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
	if PANTALLA_PAUSA != "":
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
