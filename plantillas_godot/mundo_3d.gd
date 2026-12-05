extends Node3D
## Mundo 3D creado con Atrapa Juegos Studio: recoge todos los objetos y llega a la meta.
## Cambia los valores en el Inspector (a la derecha en Godot) y pulsa F6 para probar este mundo.

@export_enum("Tercera persona", "Primera persona", "Desde arriba") var camara: String = "Tercera persona"
@export var correr_solo := false ## El personaje avanza solo hacia adelante.
@export var velocidad := 7.0
@export var fuerza_salto := 8.0
@export var gravedad := 22.0
@export var longitud := 60.0 ## Tamaño del terreno en metros.
@export var obstaculos := 10
@export var coleccionables := 15
@export var nombre_coleccionable := "Monedas"
@export var vidas := 3
@export var perseguidor := false ## Un enemigo te persigue por el terreno.
@export var color_cielo := Color(0.6, 0.85, 1)
@export var color_suelo := Color(0.35, 0.65, 0.3)
@export var color_obstaculo := Color(0.85, 0.25, 0.25)
@export var color_coleccionable := Color(1, 0.85, 0.2)
@export var semilla := 1

var jugador: CharacterBody3D
var cuerpo_visible: MeshInstance3D
var enemigo: MeshInstance3D
var camara_3d: Camera3D
var marcador: Label
var meta: MeshInstance3D
var giro := 0.0
var invencible := 0.0
var terminado := false
var peligros: Array[Node3D] = []
var premios: Array[Node3D] = []
var toque_avanzar := false
var toque_giro := 0.0


func _ready() -> void:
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
	sol.rotation_degrees = Vector3(-55, -30, 0)
	sol.shadow_enabled = true
	add_child(sol)
	var suelo := StaticBody3D.new()
	var forma_suelo := CollisionShape3D.new()
	var caja_suelo := BoxShape3D.new()
	caja_suelo.size = Vector3(longitud, 1, longitud)
	forma_suelo.shape = caja_suelo
	suelo.add_child(forma_suelo)
	suelo.add_child(_malla(BoxMesh.new(), Vector3(longitud, 1, longitud), color_suelo))
	suelo.position.y = -0.5
	add_child(suelo)
	var rng := RandomNumberGenerator.new()
	rng.seed = semilla
	var mitad := longitud / 2 - 3
	for i in obstaculos:
		var p := _malla(BoxMesh.new(), Vector3(1.5, 1.5, 1.5), color_obstaculo)
		p.position = Vector3(rng.randf_range(-mitad, mitad), 0.75, rng.randf_range(-mitad, mitad - 8))
		add_child(p)
		peligros.append(p)
	for i in coleccionables:
		var m := _malla(SphereMesh.new(), Vector3(0.7, 0.7, 0.7), color_coleccionable)
		m.position = Vector3(rng.randf_range(-mitad, mitad), 0.8, rng.randf_range(-mitad, mitad))
		add_child(m)
		premios.append(m)
	meta = _malla(CylinderMesh.new(), Vector3(2, 0.2, 2), Color.WHITE)
	meta.position = Vector3(0, 0.1, -mitad)
	add_child(meta)
	jugador = CharacterBody3D.new()
	var forma := CollisionShape3D.new()
	var capsula := CapsuleShape3D.new()
	capsula.radius = 0.45
	capsula.height = 1.6
	forma.shape = capsula
	jugador.add_child(forma)
	cuerpo_visible = _malla(CapsuleMesh.new(), Vector3(0.9, 1.6, 0.9), Juego.color_personaje())
	jugador.add_child(cuerpo_visible)
	jugador.position = Vector3(0, 1, mitad)
	add_child(jugador)
	if perseguidor:
		enemigo = _malla(BoxMesh.new(), Vector3(1.4, 2, 1.4), Color(0.4, 0.2, 0.5))
		enemigo.position = Vector3(0, 1, -mitad)
		add_child(enemigo)
	camara_3d = Camera3D.new()
	add_child(camara_3d)
	camara_3d.make_current()
	marcador = Juego.crear_hud(self)


func _malla(malla: PrimitiveMesh, tam: Vector3, color: Color) -> MeshInstance3D:
	var caja := malla as BoxMesh
	var esfera := malla as SphereMesh
	var capsula := malla as CapsuleMesh
	var cilindro := malla as CylinderMesh
	if caja != null:
		caja.size = tam
	elif esfera != null:
		esfera.radius = tam.x / 2
		esfera.height = tam.x
	elif capsula != null:
		capsula.radius = tam.x / 2
		capsula.height = tam.y
	elif cilindro != null:
		cilindro.top_radius = tam.x / 2
		cilindro.bottom_radius = tam.x / 2
		cilindro.height = tam.y
	var mat := StandardMaterial3D.new()
	mat.albedo_color = color
	malla.material = mat
	var nodo := MeshInstance3D.new()
	nodo.mesh = malla
	return nodo


func _unhandled_input(evento: InputEvent) -> void:
	if evento.is_action_pressed("ui_cancel"):
		Juego.pausar()
	var toque := evento as InputEventScreenTouch
	if toque != null:
		var tam := get_viewport().get_visible_rect().size
		if toque.pressed:
			if toque.position.x < tam.x / 3:
				toque_giro = 1.0
			elif toque.position.x > tam.x * 2 / 3:
				toque_giro = -1.0
			elif toque.position.y < tam.y / 2:
				_saltar()
			else:
				toque_avanzar = true
		else:
			toque_giro = 0.0
			toque_avanzar = false


func _saltar() -> void:
	if jugador.is_on_floor():
		jugador.velocity.y = fuerza_salto


func _physics_process(delta: float) -> void:
	if terminado:
		return
	var vel := velocidad * Juego.dificultad
	var dir := Vector3.ZERO
	if camara == "Desde arriba":
		var v := Input.get_vector("ui_left", "ui_right", "ui_up", "ui_down")
		dir = Vector3(v.x, 0, v.y)
		if dir.length() > 0.1:
			giro = atan2(-dir.x, -dir.z)
	else:
		giro += (Input.get_axis("ui_right", "ui_left") + toque_giro) * 2.5 * delta
		var avance := Input.get_axis("ui_down", "ui_up")
		if toque_avanzar or correr_solo:
			avance = 1.0
		dir = Vector3(-sin(giro), 0, -cos(giro)) * avance
	jugador.rotation.y = giro
	jugador.velocity.x = dir.x * vel
	jugador.velocity.z = dir.z * vel
	jugador.velocity.y -= gravedad * delta
	if Input.is_action_just_pressed("ui_accept"):
		_saltar()
	jugador.move_and_slide()
	var pos := jugador.position
	if pos.y < -10:
		_golpe()
		jugador.position = Vector3(0, 2, longitud / 2 - 3)
	invencible = maxf(invencible - delta, 0.0)
	cuerpo_visible.visible = invencible <= 0.0 or int(invencible * 10) % 2 == 0
	for p in peligros:
		if invencible <= 0.0 and Vector2(p.position.x - pos.x, p.position.z - pos.z).length() < 1.3 and pos.y < 2.2:
			_golpe()
	for m in premios.duplicate():
		if m.position.distance_to(pos) < 1.3:
			Juego.recoger()
			premios.erase(m)
			m.queue_free()
	if enemigo != null:
		enemigo.position = enemigo.position.move_toward(Vector3(pos.x, 1, pos.z), vel * 0.55 * delta)
		if invencible <= 0.0 and enemigo.position.distance_to(Vector3(pos.x, 1, pos.z)) < 1.4:
			_golpe()
	var adelante := Vector3(-sin(giro), 0, -cos(giro))
	match camara:
		"Primera persona":
			camara_3d.position = pos + Vector3(0, 0.6, 0)
			camara_3d.look_at(pos + Vector3(0, 0.6, 0) + adelante, Vector3.UP)
		"Desde arriba":
			camara_3d.position = pos + Vector3(0, 16, 8)
			camara_3d.look_at(pos, Vector3.UP)
		_:
			camara_3d.position = camara_3d.position.lerp(pos - adelante * 6 + Vector3(0, 3.5, 0), minf(delta * 5.0, 1.0))
			camara_3d.look_at(pos + Vector3(0, 1, 0), Vector3.UP)
	cuerpo_visible.visible = cuerpo_visible.visible and camara != "Primera persona"
	var faltan := premios.size()
	marcador.text = "%s: %d (faltan %d)   Vidas: %d" % [nombre_coleccionable, Juego.puntos, faltan, Juego.vidas]
	if faltan == 0 and Vector2(meta.position.x - pos.x, meta.position.z - pos.z).length() < 1.5:
		terminado = true
		Juego.ganar()


func _golpe() -> void:
	if invencible > 0.0:
		return
	Juego.vidas -= 1
	invencible = 1.5
	if Juego.vidas <= 0:
		terminado = true
		Juego.perder()
