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
		kind: {
			bones:
				".input {$gender :string}\n.match $gender\nf {{la que duró más que su tumba}}\n* {{el que duró más que su tumba}}",
			beasts: "el colmillo gris",
			crawlers:
				".input {$gender :string}\n.match $gender\nf {{la que cambió cien veces de piel}}\n* {{el que cambió cien veces de piel}}",
			folk: ".input {$gender :string}\n.match $gender\nf {{la de las canas}}\n* {{el de las canas}}",
			spirits: "el eco más viejo",
			stones:
				".input {$gender :string}\n.match $gender\nf {{la que ya tiene musgo}}\n* {{el que ya tiene musgo}}",
		},
	},
};
