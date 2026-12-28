/**
 * Every word of the game in Spanish, as it is spoken in the Río de la Plata.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ClassId } from "~/app/services/game/types";

import type { Words } from "./en";

const COUNTS = ["ninguno", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho"];

const CLASSES: Record<ClassId, { one: string; many: string }> = {
	warrior: { one: "guerrero", many: "guerreros" },
	mage: { one: "mago", many: "magos" },
	thief: { one: "ladrón", many: "ladrones" },
	cleric: { one: "clérigo", many: "clérigos" },
};

/** A small number in letters. */
function count(number: number): string {
	return COUNTS[number] ?? String(number);
}

function list(parts: string[]): string {
	if (parts.length < 2) return parts.join("");
	return `${parts.slice(0, -1).join(", ")} y ${parts.at(-1)}`;
}

/** The words of the page. */
export const ES: Words = {
	title: "Dungeon Builder",
	loading: "Encendiendo las antorchas…",
	failed: "No se pudieron cargar los dibujos. Recargá la página para probar de nuevo.",
	dungeon: "El dungeon, visto desde arriba",
	tooSmall:
		"Dungeon Builder está hecho para una computadora o un iPad. Necesita una pantalla más grande que esta.",

	ether: "Éter",
	arriving: (souls, ether) => `${souls} ${souls === 1 ? "ánima" : "ánimas"} en camino (+${ether})`,
	tally: {
		groups: "Grupos",
		killed: "Muertos",
		escaped: "Escaparon",
		lost: "Monstruos perdidos",
	},

	pause: "Pausar",
	resume: "Seguir",
	paused: "En pausa. Igual podés construir.",
	pace: (pace) => `Velocidad ${pace}×`,
	follow: "Seguir al grupo",
	unfollow: "Dejar de seguir",
	newGame: "Partida nueva",
	newGameAbout:
		"La misma semilla siempre trae a los mismos aventureros. Dejala vacía para una al azar.",
	seed: "Semilla",
	start: "Empezar",
	cancel: "Cancelar",
	close: "Cerrar",
	palette: "Construir",
	rows: {
		traps: { name: "Trampas", about: "Elegí una, y después una casilla del camino." },
		rooms: {
			name: "Salas",
			about: "Elegí qué le da su propósito a la sala, y después su casilla.",
		},
		monsters: { name: "Monstruos", about: "Elegí uno para invocar, y después su casilla." },
	},
	favorites: {
		empty: {
			name: "Lugar libre",
			about: "Fijá un monstruo desde la fila de monstruos para tenerlo acá.",
		},
		pin: (name) => `Fijar ${name} en la barra`,
		unpin: (name) => `Sacar ${name} de la barra`,
		replace: (name) => `La barra está llena. ¿Quién le deja su lugar a ${name}?`,
	},

	menu: {
		title: "Menú",
		name: "Nombre de este dungeon",
		continue: "Continuar",
		save: "Guardar",
		load: "Cargar",
		open: "Jugar",
		delete: "Borrar",
		back: "Volver",
		none: "Todavía no hay nada guardado en este navegador.",
		nameless: "Dungeon sin nombre",
		kinds: { hand: "Guardado a mano", auto: "Guardado automático" },
		dungeonOf: (date) => `Dungeon del ${date}`,
		played: (milliseconds) => {
			let minutes = Math.floor(milliseconds / 60_000);
			if (minutes < 1) return "menos de un minuto";
			if (minutes < 60) return `${minutes} min`;
			return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
		},
		playedFor: (time) => `Jugaste ${time}`,
		saved: "Guardado",
		savedAt: (date) => `Guardado: ${date}.`,
		notSaved: "La partida no se está guardando.",
		deleted: "Borrado.",
		unreadable: "No se puede leer. Tus otras partidas guardadas están bien.",
		broken: "Una de tus partidas guardadas no se puede leer y la salteamos. Las otras están bien.",
		sure: "¿Seguro?",
		askDelete: (name, kind) => `${name} (${kind.toLowerCase()}) se va a borrar para siempre.`,
		goesBack: (time) =>
			`Esto se guardó después de jugar ${time}, y en este dungeon llegaste más lejos. Si seguís desde acá, lo que vino después se va a reemplazar.`,
		goBack: "Volver a este punto",
		leaveAnyway: "Si te vas, perdés lo que jugaste desde la última vez que se guardó.",
		leave: "Irme igual",
		errors: {
			full: "No queda lugar en el navegador. Borrá una partida guardada para hacer espacio.",
			blocked: "Este navegador no deja que la página guarde nada.",
		},
	},

	floors: {
		name: "Pisos",
		floor: (number) => `Piso ${number}`,
		visited: "con aventureros",
		danger: "en peligro",
		goTo: (number) => `Ir al piso ${number}`,
		deepen: "Cavar un piso nuevo",
		deepenAbout: "Baja el núcleo un piso.",
		ask: (number) => `¿Cavar el piso ${number}?`,
		askAbout: (number, price) =>
			`El núcleo baja al piso ${number} para siempre, y en su lugar quedan unas escaleras. Cuesta ${price}. Ahí vas a tener que cavar desde las escaleras hasta el núcleo: mientras tanto, las ánimas esperan en las escaleras.`,
		yes: "Cavarlo",
	},
	stairs: {
		down: "Escaleras para bajar",
		up: "Escaleras para subir",
		leads: (number) => `Llevan al piso ${number}.`,
		closed: "Las ánimas esperan acá hasta que abras el camino al núcleo.",
	},

	tools: {
		dig: { name: "Cavar", about: "Abre una casilla de roca. Arrastrá para cavar una línea." },
		fill: { name: "Rellenar", about: "Vuelve a hacer roca una casilla vacía." },
		spikes: { name: "Pinchos", about: "Lastiman a quien los pisa, y tardan en rearmarse." },
		sticky: { name: "Piso pegajoso", about: "Retiene a quien lo pisa, sin lastimar." },
		chest: {
			name: "Cofre",
			about: "Su oro es la carnada. Una sala más grande atrae de más lejos.",
		},
		nest: {
			name: "Nido",
			about:
				"Cría goblins gratis, uno por cada 4 casillas de su sala. Los monstruos se curan ahí y lo defienden.",
		},
		goblin: { name: "Goblin", about: "Barato y rápido. Débil contra el acero." },
		skeleton: {
			name: "Esqueleto",
			about: "Aguanta una pelea larga, pero les teme a los clérigos.",
		},
		troll: { name: "Trol", about: "Caro y lento, y pega fortísimo." },
		remove: { name: "Quitar", about: "Saca una pieza y devuelve parte de su éter." },
	},

	refusals: {
		outside: "Eso queda fuera del piso.",
		"too-dear": "No alcanza el éter.",
		"not-rock": "Eso ya está cavado.",
		"not-floor": "Necesita una casilla cavada.",
		"not-joined": "Cavá desde una casilla que ya esté abierta.",
		occupied: "Ya hay algo ahí.",
		"blocks-the-way": "Eso cerraría el camino al núcleo.",
		"nothing-there": "No hay nada para quitar.",
		"no-chest": "No hay un cofre donde guardarlo.",
		"not-open": "Primero cavá el camino al núcleo del último piso.",
		"core-in-danger": "Hay alguien junto al núcleo. Esperá a que se vaya.",
	},

	classes: { warrior: "Guerrero", mage: "Mago", thief: "Ladrón", cleric: "Clérigo" },
	core: {
		name: "El núcleo",
		about: "Convierte ánimas en éter. Quien llega lo drena y se va más fuerte.",
	},
	entrance: { name: "La entrada", about: "Por acá entran y se escapan los aventureros." },
	belongings: {
		gold: { name: "Oro en el piso", about: "Atrae a otros hasta que lo uses." },
		gear: { name: "Armas y armaduras", about: "Atraen a otros hasta que las uses." },
	},
	facts: {
		level: "Nivel",
		health: "Vida",
		gold: "Oro",
		worth: "Vale",
		kills: "Muertes",
		drained: "Éter robado",
		escapes: "Veces que escapó",
		courage: "Coraje del grupo",
		space: "Tamaño de la sala",
		tiles: (tiles) => `${tiles} ${tiles === 1 ? "casilla" : "casillas"}`,
	},
	doing: {
		guard: "De guardia",
		fight: "Peleando",
		rest: "Curándose en el nido",
		explore: "Explorando",
		steal: "Vaciando un cofre",
		disarm: "Desarmando una trampa",
		revive: "Reviviendo a alguien del grupo",
		drain: "Drenando el núcleo",
		flee: "Corriendo a la salida",
		held: "Con los pies pegados al piso",
	},
	trap: {
		ready: "Lista",
		rearming: (seconds) => `Rearmándose, faltan ${seconds} s`,
		empty: "Vacío",
	},
	nest: {
		lair: "Los monstruos invocados a unas 10 casillas o menos vienen a curarse acá y lo defienden juntos. Una sala más grande cría más goblins, cura más rápido y vigila más lejos.",
		goblins: "Goblins",
		living: (living, most) => `${living} de ${most}`,
		next: (seconds) => `Próximo goblin: ${seconds}\u00a0s`,
		full: "Lleno. Cría otro cuando caiga uno.",
		waiting: "En espera: hay aventureros cerca.",
		crowded: "En espera de una casilla libre al lado.",
		small: "Esta sala es muy chica para criar goblins. Necesita al menos 4 casillas.",
		raised: "Se crió en un nido. No costó nada, y no devuelve éter cuando cae.",
	},
	store: "Guardar en un cofre",
	melt: "Fundir en éter",

	hints: {
		join: "Cavá desde las escaleras hasta el núcleo. Mientras tanto, las ánimas esperan ahí.",
		way: "Arrastrá de la entrada al núcleo.",
		bait: "Cavá una sala al costado para un cofre.",
		defence: "Nada defiende ese oro todavía.",
		wait: "Alguien va a querer ese oro pronto.",
		belongings: "Tocá lo que dejaron para usarlo.",
		full: "El núcleo está lleno. Gastá éter.",
	},
	notices: {
		opened: "El camino al núcleo está abierto.",
		entered: (classes) => {
			let kinds = [...new Set(classes)].map((id) => {
				let many = classes.filter((one) => one === id).length;
				return many > 1 ? `${count(many)} ${CLASSES[id].many}` : `un ${CLASSES[id].one}`;
			});
			if (classes.length === 1) return `Entró alguien sin compañía: ${list(kinds)}.`;
			return `Entraron ${count(classes.length)}: ${list(kinds)}.`;
		},
		rival: (name, id, level) => {
			let known = id === null ? name : `${name} (${CLASSES[id].one})`;
			return `Volvió ${known}${level === null ? "" : `, ahora con nivel ${level}`}.`;
		},
		fleeing: (left, gold) => {
			let who = left === 1 ? "Queda uno y corre" : `Quedan ${count(left)} y corren`;
			return `${who} a la salida${gold > 0 ? `, con ${gold} de oro` : ""}.`;
		},
		stole: (name, gold) => `${name} sacó ${gold} de oro de un cofre.`,
		pickedUp: (name, gold) => `${name} juntó ${gold} de oro que había en el piso.`,
		draining: (name) => `${name} llegó al núcleo y lo está drenando.`,
		undefended: "Cayó tu último monstruo. En el dungeon solo quedan ellos.",
		ended: (escaped, killed, gold, drained) => {
			let took = [
				...(gold > 0 ? [`${gold} de oro`] : []),
				...(drained > 0 ? [`${drained} de éter`] : []),
			];
			if (escaped === 0) return "No salió nadie.";
			let out = escaped === 1 ? "Salió uno" : `Salieron ${count(escaped)}`;
			let died = killed === 1 ? "murió uno" : `murieron ${count(killed)}`;
			let end = killed === 0 ? `${out}, y no murió nadie.` : `${out} y ${died}.`;
			return took.length === 0
				? `${end} No se llevaron nada.`
				: `${end} Se llevaron ${list(took)}.`;
		},
		born: "Tu nido crió su primer goblin. Es gratis, y van a venir más mientras haya lugar.",
		deepened: "El núcleo ahora está acá.",
		joined: "El camino al núcleo está abierto.",
		wentDown: "Bajaron por las escaleras.",
		emptied: "El núcleo quedó vacío. No podés construir hasta que vuelva algo de éter.",
	},
	look: "Mirar ahí",
};
