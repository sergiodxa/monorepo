/**
 * The words of the board in the street in Rioplatense Spanish: what each notice says of the wanderer, of an
 * outbreak, of a rare foe and of somebody who asks for help.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	title: "Avisos",
	leave: "Alejarte",
	empty: "Hoy no hay nada que avisar. Los avisos nuevos se ponen a la mañana.",
	/** Where a request is accepted, while there is any. */
	help: "Para ayudar a alguien, hablale.",
	floor: "Piso {$floor}",
	wanderer: {
		tomorrow: "Mañana viene un errante",
		today: "Hoy hay un errante",
		text: ".input {$gender :string}\n.match $gender\nf {{La {$one}, solo el día {$day}. Si la vencés, lo que deja es tuyo: una buena pieza de equipo, una gema y un cristal grande.}}\n* {{El {$one}, solo el día {$day}. Si lo vencés, lo que deja es tuyo: una buena pieza de equipo, una gema y un cristal grande.}}",
	},
	outbreak: {
		title: "Brote",
		text: "El piso está lleno de {$many}.",
		pays: "Evaristo paga por limpiarlo: preguntá en el mostrador del Gremio.",
		taken: "Ya tenés el trabajo de limpiarlo.",
	},
	king: {
		title: "Un piso tomado",
		text: ".input {$gender :string}\n.match $gender\nf {{La {$one} tomó el piso. Las salas se vuelven a llenar hasta que caiga, y espera frente a la escalera para bajar.}}\n* {{El {$one} tomó el piso. Las salas se vuelven a llenar hasta que caiga, y espera frente a la escalera para bajar.}}",
		pays: "Evaristo paga por esa corona: preguntá en el mostrador del Gremio.",
		taken: "Ya tenés el trabajo de recuperar el piso.",
	},
	rare: {
		title: "Enemigo raro",
		text: ".input {$gender :string}\n.match $gender\nf {{Hay una {$one} de otro color. Siempre deja una parte y un buen cristal.}}\n* {{Hay un {$one} de otro color. Siempre deja una parte y un buen cristal.}}",
	},
	request: {
		title: "{$from} pide ayuda",
		inside: "Hoy está en el Gremio.",
		foe: ".input {$gender :string}\n.match $gender\nf {{Quiere que alguien le gane a la {$one} {$name}.}}\n* {{Quiere que alguien le gane al {$one} {$name}.}}",
		bring: "Necesita lo que dejan {$count} {$many}: {$part}. Viven en ese piso.",
		find: "Quiere recuperar {$thing}, que quedó ahí abajo.",
		meet: "Busca a {$who}, que bajó y todavía no volvió.",
		deliver: "Quiere mandarle {$thing} a {$who}.",
		escort: "Quiere que alguien le haga compañía hasta ese piso.",
	},
};
