@tool
extends CharacterBody2D
## Jugador 2D. Flechas para moverte, Espacio para saltar. En el teléfono: toca a los lados para moverte y al centro para saltar.

@export var color: Color = Color(1, 0.54, 0.24):
	set(v):
		color = v
		_pintar()
@export var dibujo: Texture2D: ## Arrastra aquí tu propio dibujo del personaje.
	set(v):
		dibujo = v
		_pintar()
@export_range(50, 1200, 10) var velocidad: float = 320.0
@export_range(100, 2000, 10) var salto: float = 760.0
@export_range(200, 4000, 50) var gravedad: float = 1800.0
@export var corre_solo: bool = false ## Avanza sin parar (como en una carrera).
@export var vista_desde_arriba: bool = false ## Sin gravedad: se mueve en 4 direcciones.
@export var camara_lo_sigue: bool = true

var _inicio := Vector2.ZERO
var _invencible := 0.0
var _toque_dir := 0.0
var _toque_salto := false


func _ready() -> void:
	_pintar()
	if Engine.is_editor_hint():
		return
	add_to_group("jugador")
	_inicio = global_position
	var camara := get_node_or_null("Camara") as Camera2D
	if camara != null:
		camara.enabled = camara_lo_sigue
		if camara_lo_sigue:
			camara.make_current()


func _pintar() -> void:
	if not is_node_ready():
		return
	var cuerpo := get_node_or_null("Cuerpo") as Polygon2D
	var sprite := get_node_or_null("Dibujo") as Sprite2D
	if cuerpo != null:
		cuerpo.color = color
		cuerpo.visible = dibujo == null
	if sprite != null:
		sprite.texture = dibujo
		sprite.visible = dibujo != null
		if dibujo != null:
			var lado := maxf(dibujo.get_width(), dibujo.get_height())
			sprite.scale = Vector2.ONE * (96.0 / maxf(lado, 1.0))


## Lo llaman los obstáculos y enemigos.
func golpe() -> void:
	if _invencible > 0.0:
		return
	_invencible = 1.5
	Juego.golpe()


func _unhandled_input(evento: InputEvent) -> void:
	if Engine.is_editor_hint():
		return
	var toque := evento as InputEventScreenTouch
	if toque == null:
		return
	var ancho := get_viewport().get_visible_rect().size.x
	if toque.pressed:
		if corre_solo or (toque.position.x > ancho / 3 and toque.position.x < ancho * 2 / 3):
			_toque_salto = true
		else:
			_toque_dir = -1.0 if toque.position.x < ancho / 3 else 1.0
	else:
		_toque_dir = 0.0


func _physics_process(delta: float) -> void:
	if Engine.is_editor_hint():
		return
	var vel := velocidad * Juego.dificultad
	_invencible = maxf(_invencible - delta, 0.0)
	modulate.a = 0.5 if _invencible > 0.0 else 1.0
	if vista_desde_arriba:
		velocity = Input.get_vector("ui_left", "ui_right", "ui_up", "ui_down") * vel
	else:
		var dir_x := Input.get_axis("ui_left", "ui_right")
		if _toque_dir != 0.0:
			dir_x = _toque_dir
		if corre_solo:
			dir_x = 1.0
		velocity.x = dir_x * vel
		velocity.y += gravedad * delta
		var saltar := Input.is_action_just_pressed("ui_accept") or Input.is_action_just_pressed("ui_up") or _toque_salto
		if saltar and is_on_floor():
			velocity.y = -salto
		if global_position.y > _inicio.y + 2000:
			golpe()
			global_position = _inicio
			velocity = Vector2.ZERO
	_toque_salto = false
	move_and_slide()
