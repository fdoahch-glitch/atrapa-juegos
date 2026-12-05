@tool
extends CharacterBody3D
## Jugador 3D. Flechas para moverte y girar, Espacio para saltar.
## En el teléfono: toca a los lados para girar, abajo al centro para avanzar y arriba para saltar.

@export var color: Color = Color(1, 0.54, 0.24):
	set(v):
		color = v
		_pintar()
@export_enum("Tercera persona", "Primera persona", "Desde arriba") var camara: String = "Tercera persona"
@export_range(1, 30, 0.5) var velocidad: float = 7.0
@export_range(1, 30, 0.5) var salto: float = 8.0
@export_range(5, 60, 1) var gravedad: float = 22.0
@export var corre_solo: bool = false

var _invencible := 0.0
var _inicio := Vector3.ZERO
var _toque_giro := 0.0
var _toque_avanzar := false
var _camara: Camera3D


func _ready() -> void:
	_pintar()
	if Engine.is_editor_hint():
		return
	add_to_group("jugador")
	_inicio = global_position
	_camara = Camera3D.new()
	_camara.top_level = true
	add_child(_camara)
	_camara.make_current()


func _pintar() -> void:
	if not is_node_ready():
		return
	var cuerpo := get_node_or_null("Cuerpo") as MeshInstance3D
	if cuerpo != null:
		var mat := StandardMaterial3D.new()
		mat.albedo_color = color
		cuerpo.material_override = mat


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
	var tam := get_viewport().get_visible_rect().size
	if toque.pressed:
		if toque.position.x < tam.x / 3:
			_toque_giro = 1.0
		elif toque.position.x > tam.x * 2 / 3:
			_toque_giro = -1.0
		elif toque.position.y < tam.y / 2:
			_saltar()
		else:
			_toque_avanzar = true
	else:
		_toque_giro = 0.0
		_toque_avanzar = false


func _saltar() -> void:
	if is_on_floor():
		velocity.y = salto


func _physics_process(delta: float) -> void:
	if Engine.is_editor_hint():
		return
	var vel := velocidad * Juego.dificultad
	var dir := Vector3.ZERO
	if camara == "Desde arriba":
		var v := Input.get_vector("ui_left", "ui_right", "ui_up", "ui_down")
		dir = Vector3(v.x, 0, v.y)
		if dir.length() > 0.1:
			rotation.y = atan2(-dir.x, -dir.z)
	else:
		rotation.y += (Input.get_axis("ui_right", "ui_left") + _toque_giro) * 2.5 * delta
		var avance := Input.get_axis("ui_down", "ui_up")
		if _toque_avanzar or corre_solo:
			avance = 1.0
		dir = -global_transform.basis.z * avance
	velocity.x = dir.x * vel
	velocity.z = dir.z * vel
	velocity.y -= gravedad * delta
	if Input.is_action_just_pressed("ui_accept"):
		_saltar()
	move_and_slide()
	if global_position.y < _inicio.y - 20:
		golpe()
		global_position = _inicio
		velocity = Vector3.ZERO
	_invencible = maxf(_invencible - delta, 0.0)
	var cuerpo := get_node_or_null("Cuerpo") as MeshInstance3D
	if cuerpo != null:
		cuerpo.visible = camara != "Primera persona" and (_invencible <= 0.0 or int(_invencible * 10) % 2 == 0)
	var pos := global_position
	var adelante := -global_transform.basis.z
	match camara:
		"Primera persona":
			_camara.global_position = pos + Vector3(0, 0.6, 0)
			_camara.look_at(pos + Vector3(0, 0.6, 0) + adelante, Vector3.UP)
		"Desde arriba":
			_camara.global_position = pos + Vector3(0, 16, 8)
			_camara.look_at(pos, Vector3.UP)
		_:
			var meta := pos - adelante * 6 + Vector3(0, 3.5, 0)
			_camara.global_position = _camara.global_position.lerp(meta, minf(delta * 5.0, 1.0))
			_camara.look_at(pos + Vector3(0, 1, 0), Vector3.UP)
