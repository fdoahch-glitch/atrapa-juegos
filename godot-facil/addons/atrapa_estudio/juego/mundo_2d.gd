@tool
extends Node2D
## Mundo 2D de "Crear juego". Arrastra piezas (jugador, monedas, obstáculos, plataformas, meta) a este mundo.

@export_range(1, 9) var vidas: int = 3
@export var nombre_coleccionable: String = "Monedas"
@export var color_cielo: Color = Color(0.6, 0.85, 1)
@export var recoger_todo_para_ganar: bool = false ## La meta solo funciona si recogiste todo.

var _marcador: Label


func _ready() -> void:
	if Engine.is_editor_hint():
		return
	RenderingServer.set_default_clear_color(color_cielo)
	Juego.vidas = vidas
	Juego.cambiar_personaje(self)
	_marcador = Juego.crear_hud(self)


func _process(_delta: float) -> void:
	if Engine.is_editor_hint() or _marcador == null:
		return
	_marcador.text = "%s: %d   Vidas: %d" % [nombre_coleccionable, Juego.puntos, Juego.vidas]


func _unhandled_input(evento: InputEvent) -> void:
	if not Engine.is_editor_hint() and evento.is_action_pressed("ui_cancel"):
		Juego.pausar()
