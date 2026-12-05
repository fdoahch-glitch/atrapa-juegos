@tool
extends StaticBody3D
## Plataforma o suelo 3D. Cambia su tamaño con los deslizadores.

@export var tamano: Vector3 = Vector3(10, 1, 10):
	set(v):
		tamano = v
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
	var cuerpo := get_node_or_null("Cuerpo") as MeshInstance3D
	if cuerpo != null:
		var malla := BoxMesh.new()
		malla.size = tamano
		cuerpo.mesh = malla
		var mat := StandardMaterial3D.new()
		mat.albedo_color = color
		cuerpo.material_override = mat
	var forma := get_node_or_null("Forma") as CollisionShape3D
	if forma != null:
		var caja := BoxShape3D.new()
		caja.size = tamano
		forma.shape = caja
