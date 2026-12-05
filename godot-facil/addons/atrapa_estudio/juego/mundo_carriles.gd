@tool
extends Node3D
## Mundo automático de carriles (2.5D): el camino, los obstáculos y las monedas se crean solos.
## Cambia los valores en el Inspector (a la derecha en Godot) y pulsa F6 para probar este mundo.

@export_enum("Carriles desde atrás", "Lateral que sigue al jugador", "Isométrica") var camara: String = "Carriles desde atrás"
@export var correr_solo := true ## En este mundo el personaje siempre avanza solo.
@export var velocidad := 12.0
@export var fuerza_salto := 9.0
@export var gravedad := 25.0
@export var longitud := 400.0 ## Metros hasta la meta.
@export var obstaculos := 25
@export var coleccionables := 40
@export var nombre_coleccionable := "Monedas"
@export var vidas := 3
@export var perseguidor := false ## Un enemigo te sigue y se acerca cada vez que chocas.
@export var color_cielo := Color(0.6, 0.85, 1)
@export var color_suelo := Color(0.35, 0.65, 0.3)
@export var color_obstaculo := Color(0.85, 0.25, 0.25)
@export var color_coleccionable := Color(1, 0.85, 0.2)
@export var semilla := 1
@export var ancho_carril := 2.5
@export var color_jugador := Color(1, 0.54, 0.24)

var jugador: MeshInstance3D
var enemigo: MeshInstance3D
var camara_3d: Camera3D
var marcador: Label
var carril := 0
var altura := 0.0
var vel_y := 0.0
var z := 0.0
var invencible := 0.0
var distancia_enemigo := 12.0
var terminado := false
var peligros: Array[Node3D] = []
var premios: Array[Node3D] = []
var _toque_inicio := Vector2.ZERO


func _ready() -> void:
	if Engine.is_editor_hint():
		return
	Juego.vidas = vidas
	var entorno := WorldEnvironment.new()
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = color_cielo
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.7, 0.7, 0.7)
	entorno.environment = env
	add_child(entorno)
	var sol := DirectionalLight3D.new()
	sol.rotation_degrees = Vector3(-50, -30, 0)
	add_child(sol)
	var suelo := _caja(Vector3(ancho_carril * 3 + 2, 0.2, longitud + 60), color_suelo)
	suelo.position = Vector3(0, -0.1, -longitud / 2 + 20)
	var rng := RandomNumberGenerator.new()
	rng.seed = semilla
	for i in obstaculos:
		var p := _caja(Vector3(ancho_carril * 0.8, 1.2, 1.0), color_obstaculo)
		p.position = Vector3((rng.randi_range(0, 2) - 1) * ancho_carril, 0.6, -rng.randf_range(25, longitud - 10))
		peligros.append(p)
	for i in coleccionables:
		var m := _esfera(0.35, color_coleccionable)
		m.position = Vector3((rng.randi_range(0, 2) - 1) * ancho_carril, 0.8, -rng.randf_range(10, longitud - 5))
		premios.append(m)
	var meta := _caja(Vector3(ancho_carril * 3 + 2, 4, 0.3), Color.WHITE)
	meta.position = Vector3(0, 2, -longitud)
	jugador = MeshInstance3D.new()
	var capsula := CapsuleMesh.new()
	capsula.radius = 0.45
	capsula.height = 1.6
	jugador.mesh = capsula
	jugador.material_override = _material(color_jugador)
	add_child(jugador)
	if perseguidor:
		enemigo = _caja(Vector3(1.6, 2.2, 1.6), Color(0.4, 0.2, 0.5))
	camara_3d = Camera3D.new()
	add_child(camara_3d)
	camara_3d.make_current()
	marcador = Juego.crear_hud(self)


func _material(color: Color) -> StandardMaterial3D:
	var mat := StandardMaterial3D.new()
	mat.albedo_color = color
	return mat


func _caja(tam: Vector3, color: Color) -> MeshInstance3D:
	var nodo := MeshInstance3D.new()
	var malla := BoxMesh.new()
	malla.size = tam
	nodo.mesh = malla
	nodo.material_override = _material(color)
	add_child(nodo)
	return nodo


func _esfera(radio: float, color: Color) -> MeshInstance3D:
	var nodo := MeshInstance3D.new()
	var malla := SphereMesh.new()
	malla.radius = radio
	malla.height = radio * 2
	nodo.mesh = malla
	nodo.material_override = _material(color)
	add_child(nodo)
	return nodo


func _unhandled_input(evento: InputEvent) -> void:
	if Engine.is_editor_hint():
		return
	if evento.is_action_pressed("ui_left"):
		carril = maxi(carril - 1, -1)
	elif evento.is_action_pressed("ui_right"):
		carril = mini(carril + 1, 1)
	elif evento.is_action_pressed("ui_up") or evento.is_action_pressed("ui_accept"):
		_saltar()
	elif evento.is_action_pressed("ui_cancel"):
		Juego.pausar()
	var toque := evento as InputEventScreenTouch
	if toque != null:
		if toque.pressed:
			_toque_inicio = toque.position
		else:
			var d := toque.position - _toque_inicio
			if absf(d.x) > 60 and absf(d.x) > absf(d.y):
				carril = clampi(carril + (1 if d.x > 0 else -1), -1, 1)
			else:
				_saltar()


func _saltar() -> void:
	if altura <= 0.0:
		vel_y = fuerza_salto


func _process(delta: float) -> void:
	if Engine.is_editor_hint() or terminado:
		return
	z -= velocidad * Juego.dificultad * delta
	vel_y -= gravedad * delta
	altura = maxf(altura + vel_y * delta, 0.0)
	if altura <= 0.0:
		vel_y = 0.0
	invencible = maxf(invencible - delta, 0.0)
	var x := lerpf(jugador.position.x, carril * ancho_carril, minf(delta * 12.0, 1.0))
	jugador.position = Vector3(x, 0.8 + altura, z)
	jugador.visible = invencible <= 0.0 or int(invencible * 10) % 2 == 0
	for p in peligros:
		if invencible <= 0.0 and absf(p.position.z - z) < 0.8 and absf(p.position.x - x) < ancho_carril * 0.5 and altura < 1.1:
			_golpe()
	for m in premios.duplicate():
		if absf(m.position.z - z) < 0.8 and absf(m.position.x - x) < ancho_carril * 0.5 and absf(m.position.y - jugador.position.y) < 1.2:
			Juego.recoger()
			premios.erase(m)
			m.queue_free()
	if enemigo != null:
		enemigo.position = Vector3(x, 1.1, z + distancia_enemigo)
	match camara:
		"Lateral que sigue al jugador":
			camara_3d.position = Vector3(12, 3, z - 3)
		"Isométrica":
			camara_3d.position = Vector3(9, 9, z + 9)
		_:
			camara_3d.position = Vector3(0, 4, z + 7)
	camara_3d.look_at(Vector3(0, 1, z - 4), Vector3.UP)
	marcador.text = "%s: %d   Vidas: %d   %d m" % [nombre_coleccionable, Juego.puntos, Juego.vidas, int(-z)]
	if -z >= longitud:
		terminado = true
		Juego.ganar()


func _golpe() -> void:
	Juego.vidas -= 1
	invencible = 1.5
	distancia_enemigo = maxf(distancia_enemigo - 4.0, 2.0)
	if Juego.vidas <= 0:
		terminado = true
		Juego.perder()
