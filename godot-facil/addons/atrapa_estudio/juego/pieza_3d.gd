@tool
extends Area3D
## Pieza 3D de "Crear juego": moneda, obstáculo, meta o enemigo.

@export_enum("moneda", "obstaculo", "meta", "enemigo") var tipo: String = "moneda"
@export var color: Color = Color(1, 0.82, 0.2):
	set(v):
		color = v
		_pintar()
@export_range(0, 40, 0.5) var recorrido: float = 6.0 ## Solo enemigos: cuánto camina de ida y vuelta.
@export_range(0, 20, 0.5) var rapidez: float = 3.0 ## Solo enemigos.

var _origen := Vector3.ZERO
var _tiempo := 0.0


func _ready() -> void:
	_pintar()
	if Engine.is_editor_hint():
		return
	add_to_group(tipo)
	_origen = position
	body_entered.connect(_al_tocar)


func _pintar() -> void:
	if not is_node_ready():
		return
	var cuerpo := get_node_or_null("Cuerpo") as MeshInstance3D
	if cuerpo != null:
		var mat := StandardMaterial3D.new()
		mat.albedo_color = color
		cuerpo.material_override = mat


func _al_tocar(cuerpo: Node3D) -> void:
	if not cuerpo.is_in_group("jugador"):
		return
	match tipo:
		"moneda":
			Juego.recoger()
			queue_free()
		"meta":
			var mundo := get_tree().current_scene
			var exige := mundo != null and mundo.get("recoger_todo_para_ganar") == true
			if exige and get_tree().get_nodes_in_group("moneda").size() > 0:
				return
			Juego.ganar()
		_:
			if cuerpo.has_method("golpe"):
				cuerpo.call("golpe")


func _physics_process(delta: float) -> void:
	if Engine.is_editor_hint():
		return
	if tipo == "moneda":
		rotate_y(delta * 2.0)
	if tipo != "enemigo" or recorrido <= 0.0:
		return
	_tiempo += delta * rapidez / recorrido
	position.x = _origen.x + sin(_tiempo * PI) * recorrido * 0.5
