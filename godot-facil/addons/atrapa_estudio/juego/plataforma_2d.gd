@tool
extends StaticBody2D
## Plataforma o suelo 2D. Cambia el ancho y el alto con los deslizadores.

@export_range(40, 6000, 10) var ancho: float = 400.0:
	set(v):
		ancho = v
		_pintar()
@export_range(20, 800, 10) var alto: float = 60.0:
	set(v):
		alto = v
		_pintar()
@export var color: Color = Color(0.35, 0.65, 0.3):
	set(v):
		color = v
		_pintar()


func _ready() -> void:
	_pintar()


func _pintar() -> void:
	if not is_node_ready():
		return
	var cuerpo := get_node_or_null("Cuerpo") as Polygon2D
	if cuerpo != null:
		cuerpo.color = color
		cuerpo.polygon = PackedVector2Array([Vector2(0, 0), Vector2(ancho, 0), Vector2(ancho, alto), Vector2(0, alto)])
	var forma := get_node_or_null("Forma") as CollisionShape2D
	if forma != null:
		var rect := RectangleShape2D.new()
		rect.size = Vector2(ancho, alto)
		forma.shape = rect
		forma.position = Vector2(ancho, alto) / 2
