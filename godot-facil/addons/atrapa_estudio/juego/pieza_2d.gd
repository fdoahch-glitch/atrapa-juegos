@tool
extends Area2D
## Pieza 2D de "Crear juego": moneda, obstáculo, meta o enemigo.

@export_enum("moneda", "obstaculo", "meta", "enemigo") var tipo: String = "moneda"
@export var color: Color = Color(1, 0.82, 0.2):
	set(v):
		color = v
		_pintar()
@export var dibujo: Texture2D: ## Arrastra aquí tu propio dibujo.
	set(v):
		dibujo = v
		_pintar()
@export_range(0, 1000, 10) var recorrido: float = 200.0 ## Solo enemigos: cuánto camina de ida y vuelta.
@export_range(0, 600, 10) var rapidez: float = 120.0 ## Solo enemigos.

var _origen := Vector2.ZERO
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
			sprite.scale = Vector2.ONE * (64.0 / maxf(lado, 1.0))


func _al_tocar(cuerpo: Node2D) -> void:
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
	if Engine.is_editor_hint() or tipo != "enemigo" or recorrido <= 0.0:
		return
	_tiempo += delta * rapidez / recorrido
	position.x = _origen.x + sin(_tiempo * PI) * recorrido * 0.5
