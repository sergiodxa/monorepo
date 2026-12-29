/**
 * The texts of the cheats in Rioplatense Spanish, with the same keys as the English ones.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	title: "Trucos",
	unlocked: "¡Hay trucos en el menú de pausa!",
	mark: "Con trucos",
	back: "Volver",
	on: "sí",
	off: "no",
	/** The parts of the menu. */
	groups: {
		character: "Personaje",
		magic: "Magia",
		gear: "Equipo",
		dungeon: "Mazmorra",
		looks: "Solo para mirar",
	},
	hardcore:
		"Este personaje tiene una sola vida y se gana todo con ella. Acá solo podés cambiar cómo se ve el juego.",
	errand: "Para ir a un piso o cambiar de dios, primero registrate en el Gremio.",
	fallen: "Esperá a que tu personaje esté de nuevo en pie.",
	ask: {
		title: "¿Usar trucos?",
		note: "Esta partida va a quedar marcada para siempre como una con trucos, y su diario lo va a decir.",
		cancel: "Volver",
		confirm: "Usarlos",
	},
	lasting: {
		life: "Vida infinita",
		stamina: "Estamina infinita",
		mana: "Maná infinito",
		rare: "Enemigos raros",
	},
	heads: "Cabezas gigantes",
	greens: "Colores de Game Boy",
	purse: {
		title: "Monedas y cristales",
		coins: "Monedas: {$count}",
		crystals: "Cristales: {$count}",
		more: { coins: "{$count} monedas más", crystals: "{$count} cristales más" },
		thousands: "+{$count} mil",
	},
	floor: {
		title: "Ir a un piso",
		pick: "Piso {$floor}",
		go: "Ir",
		less: "{$count} pisos menos",
		more: "{$count} pisos más",
	},
	growth: {
		title: "Atributos y nivel",
		level: "Subir a nivel {$level}",
		next: "Todos: una letra más",
		top: "Todos a S",
		raise: "{$attribute}: {$letter}",
	},
	god: { title: "Cambiar de dios", now: "Ahora: {$god}" },
	spells: {
		title: "Aprender un hechizo",
		count: "{$count} hechizos",
		says: "Acá están todos. Aprendé el que quieras.",
		leave: "Volver",
		branch: "{$branch}: {$count} hechizos",
		see: "Ver sus libros",
		take: "Aprenderlo o cambiarle el nivel",
		known: "Lo sabés, a nivel {$level}.",
		level: "Nivel {$level}",
		less: "{$count} niveles menos",
		more: "{$count} niveles más",
		into: "Lugar {$slot}: {$spell}",
		empty: "vacío",
		holds: "{$spell} {$level}",
		set: "Dejarlo a nivel {$level}",
		choose: "Aprenderlo en",
	},
};
