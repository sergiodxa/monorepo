/**
 * The titles of the foes with a name in Rioplatense Spanish, each as it goes after the name. They agree with the gender of the species, and none gives the character one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	/** The place a title is about, which its text puts after what the foe is there. */
	places: {
		caves: "de las cuevas",
		mine: "de la mina",
		labyrinth: "del laberinto",
		forest: "del bosque",
		marsh: "del pantano",
		loom: "del telar",
		ruins: "de las ruinas",
		temple: "del templo",
		reef: "del nido",
		forge: "de la forja",
		rivers: "de los ríos de lava",
		bronze: "de la ciudad de bronce",
		frozen: "del hielo",
		crypt: "de la cripta",
		lair: "de la guarida del lobo",
		dragons: "de la guarida de los dragones",
		burrow: "de la madriguera",
		catacombs: "de las catacumbas",
		garden: "del jardín salvaje",
		aerie: "del nido de las arpías",
		swamp: "de la ciénaga",
		serpents: "de las serpientes",
		fortress: "de la fortaleza orca",
		gate: "de la puerta demoníaca",
		castle: "del castillo maldito",
		mountain: "de la montaña oni",
	},
	/** What a rival earns by winning twice. */
	second: {
		scourge: "el azote de {$god}",
		torment: "el tormento de {$god}",
		terror: "el terror {$place}",
		owner:
			".input {$gender :string}\n.match $gender\nf {{la dueña del piso {$floor}}}\n* {{el dueño del piso {$floor}}}",
		thief:
			".input {$goods :string}\n.input {$gender :string}\n.match $goods $gender\nweapon f {{la ladrona de armas}}\nweapon * {{el ladrón de armas}}\nshield f {{la ladrona de escudos}}\nshield * {{el ladrón de escudos}}\nfocus f {{la ladrona de reliquias}}\nfocus * {{el ladrón de reliquias}}\narmor f {{la ladrona de armaduras}}\narmor * {{el ladrón de armaduras}}\naccessory f {{la ladrona de joyas}}\naccessory * {{el ladrón de joyas}}\n* f {{la ladrona de cristales}}\n* * {{el ladrón de cristales}}",
		twice:
			".input {$gender :string}\n.match $gender\nf {{la que venció dos veces}}\n* {{el que venció dos veces}}",
		stronger:
			".input {$gender :string}\n.match $gender\nf {{la que volvió más fuerte}}\n* {{el que volvió más fuerte}}",
		lesson: "la lección del piso {$floor}",
		news: "el mal rato {$place}",
		waits:
			".input {$gender :string}\n.match $gender\nf {{la que sabe dónde esperar}}\n* {{el que sabe dónde esperar}}",
		boaster:
			".input {$gender :string}\n.match $gender\nf {{la que se lo contó a todos}}\n* {{el que se lo contó a todos}}",
		talk: "el rumor {$place}",
		pebble: "la piedrita de {$god}",
		kind: {
			bones:
				".input {$gender :string}\n.match $gender\nf {{la que no descansa}}\n* {{el que no descansa}}",
			beasts: "la fiera indomable",
			crawlers: "la trampa paciente",
			folk: ".input {$gender :string}\n.match $gender\nf {{la de las manos largas}}\n* {{el de las manos largas}}",
			spirits:
				".input {$gender :string}\n.match $gender\nf {{la que no deja huellas}}\n* {{el que no deja huellas}}",
			stones:
				".input {$gender :string}\n.match $gender\nf {{la que no retrocede}}\n* {{el que no retrocede}}",
		},
	},
	/** What it earns by winning again, greater than the one before. */
	third: {
		nightmare: "la pesadilla de {$god}",
		fearless:
			".input {$gender :string}\n.match $gender\nf {{la que desafía a {$god}}}\n* {{el que desafía a {$god}}}",
		ruler:
			".input {$gender :string}\n.match $gender\nf {{la reina {$place}}}\n* {{el rey {$place}}}",
		last: "la última palabra del piso {$floor}",
		hoarder:
			".input {$gender :string}\n.match $gender\nf {{la de las manos llenas}}\n* {{el de las manos llenas}}",
		thrice:
			".input {$gender :string}\n.match $gender\nf {{la que venció tres veces}}\n* {{el que venció tres veces}}",
		undefeated: ".input {$gender :string}\n.match $gender\nf {{la Invicta}}\n* {{el Invicto}}",
		wall: "el muro del piso {$floor}",
		storm: "la tormenta {$place}",
		debt: "la cuenta pendiente de {$god}",
		song: ".input {$gender :string}\n.match $gender\nf {{la que ya tiene su canción}}\n* {{el que ya tiene su canción}}",
		proud:
			".input {$gender :string}\n.match $gender\nf {{la que no sabe perder}}\n* {{el que no sabe perder}}",
		ten: ".input {$gender :string}\n.match $gender\nf {{la que vale por diez}}\n* {{el que vale por diez}}",
		settled:
			".input {$gender :string}\n.match $gender\nf {{la que no se mueve del piso {$floor}}}\n* {{el que no se mueve del piso {$floor}}}",
		kind: {
			bones:
				".input {$gender :string}\n.match $gender\nf {{la que ni la muerte quiso}}\n* {{el que ni la muerte quiso}}",
			beasts: "la boca de la noche",
			crawlers: "el final del camino",
			folk: "el orgullo de los suyos",
			spirits: "la voz de la oscuridad",
			stones: "la última muralla",
		},
	},
	/** What people say of a foe they ask about: the harm it does, never whom it beat. */
	known: {
		danger: "el peligro {$place}",
		plague: "la plaga {$place}",
		shadow: "la sombra {$place}",
		avoided:
			".input {$gender :string}\n.match $gender\nf {{la que nadie se quiere cruzar}}\n* {{el que nadie se quiere cruzar}}",
		chaser:
			".input {$gender :string}\n.match $gender\nf {{la que hace correr a todos}}\n* {{el que hace correr a todos}}",
		fright: "el susto {$place}",
		infamous: "la mala fama {$place}",
		torches:
			".input {$gender :string}\n.match $gender\nf {{la que apaga las antorchas}}\n* {{el que apaga las antorchas}}",
		home: "la razón para no bajar",
		sudden:
			".input {$gender :string}\n.match $gender\nf {{la que nunca avisa}}\n* {{el que nunca avisa}}",
		guest: "la visita inesperada",
		noise: "el ruido {$place}",
		bags: ".input {$gender :string}\n.match $gender\nf {{la que vacía las mochilas}}\n* {{el que vacía las mochilas}}",
		corner:
			".input {$gender :string}\n.match $gender\nf {{la que espera a la vuelta}}\n* {{el que espera a la vuelta}}",
		headache: "el enojo {$place}",
		kind: {
			bones:
				".input {$gender :string}\n.match $gender\nf {{la que no deja dormir}}\n* {{el que no deja dormir}}",
			beasts: "la fiera suelta",
			crawlers: "la trampa viva",
			folk: ".input {$gender :string}\n.match $gender\nf {{la que cobra peaje}}\n* {{el que cobra peaje}}",
			spirits: "la perdición de los viajeros",
			stones:
				".input {$gender :string}\n.match $gender\nf {{la que cierra el paso}}\n* {{el que cierra el paso}}",
		},
	},
	/** What a monster is called after so many years where few people arrive. */
	old: {
		unseen:
			".input {$gender :string}\n.match $gender\nf {{la que nadie vio llegar}}\n* {{el que nadie vio llegar}}",
		ancient:
			".input {$gender :string}\n.match $gender\nf {{la que tiene {$age} siglos}}\n* {{el que tiene {$age} siglos}}",
		elder:
			".input {$gender :string}\n.match $gender\nf {{la más vieja {$place}}}\n* {{el más viejo {$place}}}",
		alone:
			".input {$gender :string}\n.match $gender\nf {{la que no recibe visitas}}\n* {{el que no recibe visitas}}",
		memory: "la memoria del piso {$floor}",
		before:
			".input {$gender :string}\n.match $gender\nf {{la anterior a la escalera}}\n* {{el anterior a la escalera}}",
		sunless:
			".input {$gender :string}\n.match $gender\nf {{la que se olvidó del sol}}\n* {{el que se olvidó del sol}}",
		uncounted:
			".input {$gender :string}\n.match $gender\nf {{la que perdió la cuenta de los años}}\n* {{el que perdió la cuenta de los años}}",
		torch:
			".input {$gender :string}\n.match $gender\nf {{la que vio la primera antorcha}}\n* {{el que vio la primera antorcha}}",
		stones:
			".input {$gender :string}\n.match $gender\nf {{la que conoce cada piedra}}\n* {{el que conoce cada piedra}}",
		kings:
			".input {$gender :string}\n.match $gender\nf {{la que vio caer a tres reyes}}\n* {{el que vio caer a tres reyes}}",
		sleeper:
			".input {$gender :string}\n.match $gender\nf {{la que durmió un siglo entero}}\n* {{el que durmió un siglo entero}}",
		walls:
			".input {$gender :string}\n.match $gender\nf {{la que vio levantar las paredes}}\n* {{el que vio levantar las paredes}}",
		adventurer:
			".input {$gender :string}\n.match $gender\nf {{la que vio al primer héroe}}\n* {{el que vio al primer héroe}}",
		unhurried:
			".input {$gender :string}\n.match $gender\nf {{la que nunca tiene apuro}}\n* {{el que nunca tiene apuro}}",
		footsteps:
			".input {$gender :string}\n.match $gender\nf {{la que reconoce cada paso}}\n* {{el que reconoce cada paso}}",
		farewell:
			".input {$gender :string}\n.match $gender\nf {{la que vio irse a todos}}\n* {{el que vio irse a todos}}",
		silence:
			".input {$gender :string}\n.match $gender\nf {{la amiga del silencio}}\n* {{el amigo del silencio}}",
		legend: "la leyenda {$place}",
		story: "el cuento {$place}",
		patience: "la paciencia del piso {$floor}",
		secret: "el secreto del piso {$floor}",
		root: "la raíz {$place}",
		key: ".input {$gender :string}\n.match $gender\nf {{la que guarda la primera llave}}\n* {{el que guarda la primera llave}}",
		already:
			".input {$gender :string}\n.match $gender\nf {{la que ya estaba acá}}\n* {{el que ya estaba acá}}",
		stairs:
			".input {$gender :string}\n.match $gender\nf {{la que nunca subió la escalera}}\n* {{el que nunca subió la escalera}}",
		waiting:
			".input {$gender :string}\n.match $gender\nf {{la que se cansó de esperar}}\n* {{el que se cansó de esperar}}",
		tricks:
			".input {$gender :string}\n.match $gender\nf {{la que aprendió todos los trucos}}\n* {{el que aprendió todos los trucos}}",
		last: ".input {$gender :string}\n.match $gender\nf {{la última de su época}}\n* {{el último de su época}}",
		dust: ".input {$gender :string}\n.match $gender\nf {{la que junta polvo}}\n* {{el que junta polvo}}",
		time: ".input {$gender :string}\n.match $gender\nf {{la que le ganó al tiempo}}\n* {{el que le ganó al tiempo}}",
		nights:
			".input {$gender :string}\n.match $gender\nf {{la de las mil noches}}\n* {{el de las mil noches}}",
		echoes:
			".input {$gender :string}\n.match $gender\nf {{la que habla con los ecos}}\n* {{el que habla con los ecos}}",
		mornings:
			".input {$gender :string}\n.match $gender\nf {{la que no cree en las mañanas}}\n* {{el que no cree en las mañanas}}",
		remembers:
			".input {$gender :string}\n.match $gender\nf {{la que se acuerda de todo}}\n* {{el que se acuerda de todo}}",
		relic: "la reliquia {$place}",
		first:
			".input {$gender :string}\n.match $gender\nf {{la primera en llegar}}\n* {{el primero en llegar}}",
		guards:
			".input {$gender :string}\n.match $gender\nf {{la guardiana de lo perdido}}\n* {{el guardián de lo perdido}}",
		always:
			".input {$gender :string}\n.match $gender\nf {{la que espera desde siempre}}\n* {{el que espera desde siempre}}",
		witness:
			".input {$gender :string}\n.match $gender\nf {{la testigo del piso {$floor}}}\n* {{el testigo del piso {$floor}}}",
		forgotten:
			".input {$gender :string}\n.match $gender\nf {{la que el tiempo olvidó}}\n* {{el que el tiempo olvidó}}",
		drips:
			".input {$gender :string}\n.match $gender\nf {{la que cuenta las goteras}}\n* {{el que cuenta las goteras}}",
		river:
			".input {$gender :string}\n.match $gender\nf {{la que vio secarse un río}}\n* {{el que vio secarse un río}}",
		grandparent:
			".input {$gender :string}\n.match $gender\nf {{la abuela {$place}}}\n* {{el abuelo {$place}}}",
		jokes:
			".input {$gender :string}\n.match $gender\nf {{la que ya escuchó todos los chistes}}\n* {{el que ya escuchó todos los chistes}}",
		habit: {
			bones:
				".input {$gender :string}\n.match $gender\nf {{la que todavía no se acostó}}\n* {{el que todavía no se acostó}}",
			beasts: "la fiera paciente",
			crawlers:
				".input {$gender :string}\n.match $gender\nf {{la dueña de los rincones}}\n* {{el dueño de los rincones}}",
			folk: ".input {$gender :string}\n.match $gender\nf {{la que ya se jubiló}}\n* {{el que ya se jubiló}}",
			spirits: "la primera niebla",
			stones:
				".input {$gender :string}\n.match $gender\nf {{la que echó raíces}}\n* {{el que echó raíces}}",
		},
		tale: {
			bones:
				".input {$gender :string}\n.match $gender\nf {{la que tiene otro ataúd}}\n* {{el que tiene otro ataúd}}",
			beasts: "el instinto más viejo",
			crawlers:
				".input {$gender :string}\n.match $gender\nf {{la de los mil pasos}}\n* {{el de los mil pasos}}",
			folk: ".input {$gender :string}\n.match $gender\nf {{la que inventó las trampas}}\n* {{el que inventó las trampas}}",
			spirits:
				".input {$gender :string}\n.match $gender\nf {{la que cruzó todas las paredes}}\n* {{el que cruzó todas las paredes}}",
			stones:
				".input {$gender :string}\n.match $gender\nf {{la que vio moverse una montaña}}\n* {{el que vio moverse una montaña}}",
		},
		kind: {
			bones:
				".input {$gender :string}\n.match $gender\nf {{la que duró más que su tumba}}\n* {{el que duró más que su tumba}}",
			beasts: "la fiera gris",
			crawlers:
				".input {$gender :string}\n.match $gender\nf {{la que cambió cien veces de piel}}\n* {{el que cambió cien veces de piel}}",
			folk: ".input {$gender :string}\n.match $gender\nf {{la de las canas}}\n* {{el de las canas}}",
			spirits: "el eco más viejo",
			stones:
				".input {$gender :string}\n.match $gender\nf {{la que ya tiene musgo}}\n* {{el que ya tiene musgo}}",
		},
	},
};
