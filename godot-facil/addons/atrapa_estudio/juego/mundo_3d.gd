@tool
extends Node3D
## Mundo 3D de "Crear juego". Arrastra piezas (jugador, monedas, obstáculos, plataformas, meta) a este mundo.

@export_range(1, 9) var vidas: int = 3
@export var nombre_coleccionable: String = "Monedas"
@export var color_cielo: Color = Color(0.6, 0.85, 1)
@export var recoger_todo_para_ganar: bool = false ## La meta solo funciona si recogiste todo.

var _marcador: Label


func _ready() -> void:
	if Engine.is_editor_hint():
		return
	if not _tiene_hijo_de_tipo("WorldEnvironment"):
		var entorno := WorldEnvironment.new()
		var env := Environment.new()
		env.background_mode = Environment.BG_COLOR
		env.background_color = color_cielo
		env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
		env.ambient_light_color = Color(0.7, 0.7, 0.7)
		entorno.environment = env
		add_child(entorno)
	if not _tiene_hijo_de_tipo("DirectionalLight3D"):
		var sol := DirectionalLight3D.new()
		sol.rotation_degrees = Vector3(-55, -30, 0)
		sol.shadow_enabled = true
		add_child(sol)
	Juego.vidas = vidas
	Juego.cambiar_personaje(self)
	_marcador = Juego.crear_hud(self)


func _tiene_hijo_de_tipo(clase: String) -> bool:
	for hijo in get_children():
		if hijo.is_class(clase):
			return true
	return false


func _process(_delta: float) -> void:
	if Engine.is_editor_hint() or _marcador == null:
		return
	_marcador.text = "%s: %d   Vidas: %d" % [nombre_coleccionable, Juego.puntos, Juego.vidas]


func _unhandled_input(evento: InputEvent) -> void:
	if not Engine.is_editor_hint() and evento.is_action_pressed("ui_cancel"):
		Juego.pausar()
