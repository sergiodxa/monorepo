/**
 * The sets of equipment in Rioplatense Spanish: whose each one is, what its pieces are called, what it does once it is
 * complete, and what the inventory says of the ones the character has begun.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The name of every piece, which the lists of items use too. */
export const SET_PIECE_NAMES = {
	"goblin-king-head": "Corona de lata",
	"goblin-king-jewel": "Anillo del tesoro",
	"lich-head": "Corona de huesos",
	"lich-jewel": "Amuleto del liche",
	"rat-king-head": "Corona mordida",
	"rat-king-jewel": "Anillo de queso",
	"slime-king-head": "Corona gelatinosa",
	"slime-king-jewel": "Anillo pegajoso",
	"wasp-queen-head": "Corona de panal",
	"wasp-queen-jewel": "Amuleto de miel",
	"toad-king-head": "Corona de la laguna",
	"toad-king-jewel": "Anillo de burbuja",
	"triton-king-head": "Corona de perlas",
	"triton-king-jewel": "Anillo de caracola",
	"orc-king-head": "Corona de hierro",
	"orc-king-jewel": "Amuleto del colmillo",
	"imp-king-head": "Corona de llamas",
	"imp-king-jewel": "Anillo de humo",
	"wight-king-head": "Corona helada",
	"wight-king-jewel": "Amuleto del invierno",
	"harpy-queen-head": "Corona de plumas",
	"harpy-queen-jewel": "Amuleto del chillido",
	"lamia-queen-head": "Corona de la serpiente",
	"lamia-queen-jewel": "Anillo enroscado",
	"lizardman-king-head": "Corona del pantano",
	"lizardman-king-jewel": "Amuleto de caparazón",
	"oni-king-head": "Corona de cuernos",
	"oni-king-jewel": "Amuleto del garrote",
};

export default {
	title: "Conjuntos",
	about: "Un conjunto da su poder solo mientras llevás todas sus piezas a la vez.",
	part: "Conjunto: {$set}.",
	whole: "Completo: {$gives}",
	on: "Llevás el conjunto completo: {$gives}",
	count: "{$count} de {$all}",
	/** Where each piece is. */
	states: { worn: "En uso", owned: "En tu poder", missing: "Por encontrar" },
	lacks: "Te falta: {$pieces}.",
	ready: "Lo tenés entero: ponételo para sentir su poder.",
	drops: "Al caer deja, de a una por vez: {$pieces}.",
	back: "Volver",
	/** Whose each set is. */
	names: {
		"goblin-king": "El rey goblin",
		lich: "El liche",
		"rat-king": "El rey rata",
		"slime-king": "El rey limo",
		"wasp-queen": "La reina avispa",
		"toad-king": "El rey sapo",
		"triton-king": "El rey tritón",
		"orc-king": "El rey orco",
		"imp-king": "El rey diablillo",
		"wight-king": "El rey tumulario",
		"harpy-queen": "La reina arpía",
		"lamia-queen": "La reina lamia",
		"lizardman-king": "El rey hombre lagarto",
		"oni-king": "El rey oni",
	},
	/** What each one does while it is worn whole. */
	gives: {
		"goblin-king": "Uno de cada tres enemigos que derribás deja monedas.",
		lich: "Cada enemigo que derribás te devuelve algo de maná.",
		"rat-king": "Cuantos más enemigos hay cerca, más rápido te movés.",
		"slime-king": "Una herida suelta un limo chico que pelea por vos un rato.",
		"wasp-queen": "Cada quinto golpe seguido envenena.",
		"toad-king": "Rodás más lejos y, donde caés, lastimás a quien esté cerca.",
		"triton-king": "Cada ataque cargado lanza una ola hacia adelante.",
		"orc-king": "Cuantas más heridas tenés, más fuerte pegás.",
		"imp-king": "Tras una herida, aparecés al otro lado de la sala.",
		"wight-king": "El frío que te rodea hace más lento a quien se acerca.",
		"harpy-queen": "Cuando te hieren, un chillido empuja a todos lejos.",
		"lamia-queen": "El último golpe de cada cadena deja al enemigo sin poder moverse del lugar.",
		"lizardman-king": "Tu armadura para golpes más fuertes.",
		"oni-king": "Cada ataque cargado abre el suelo hacia adelante.",
	},
};
