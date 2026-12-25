/**
 * What the adventurers of the Guild say in Rioplatense Spanish: the ones who come and go between the
 * town and the places below, with what each prays for before their own god.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import lost, { without } from "./lost/es";
import stories from "./stories/es";

export default {
	/** The story of each one, chapter by chapter. */
	stories,
	without,
	lost,
	people: {
		"adventurer-4": {
			name: "Mirta",
			first: "El escudo se levanta antes del golpe. Después del golpe se llama arrepentimiento.",
			second: "Cada quince pisos, una ciudad. Un piso antes, un jefe. Contá, y nada te sorprende.",
			third: "Hoy bajaron cinco de los míos. Volvieron cinco. Es el único número del que presumo.",
		},
		"adventurer-5": {
			name: "Bosco",
			first:
				"Abajo, cada cinco pisos, hay una carpa donde te levantás sin un rasguño. La sopa la llevo yo.",
			second:
				"El martillo es para los escudos. La cuchara, para todo lo demás. Nadie pregunta por la cuchara.",
			third:
				"Nadie debería pelear con la panza vacía. Nadie debería pelear, bah. Pero primero, pan.",
		},
		"adventurer-6": {
			name: "Lía",
			first: "¡Cartas, paquetes, chismes! Los chismes son gratis, y siempre llegan primero.",
			second:
				"En las zonas seguras te venden la vuelta a casa, con bolsa y todo. Es casi trampa. Me encanta.",
			third:
				"Le aposté diez monedas a Ragnar a que el piso nueve era el tres. Nunca gané diez monedas tan rápido.",
		},
		"adventurer-7": {
			name: "Tadeo",
			first:
				"Buen día. Disculpá los guantes. Si me los saco, vas a tener que conocer a mis nudillos.",
			second: "Para pegar con los puños hay que acercarse. Sería una grosería no saludar antes.",
			third:
				"A quien se cayó no se le pega. Uno espera a que se levante, y después pide disculpas.",
		},
		"adventurer-8": {
			name: "Sunna",
			first: "Qué calor hace acá arriba.",
			second: "¿Son muchos? Espalda contra la pared. Así vienen de frente. Así es fácil.",
			third: "Busco a alguien. No. A vos no.",
		},
		"adventurer-9": {
			name: "Amaru",
			first: "¡Anoche conté cuatro rayos! Fermín dice que los conté en voz alta. Durmiendo.",
			second: "¡Ya fui al piso cinco! ¡Dos veces! ¡La segunda hasta abrí los ojos!",
			third:
				"Fermín dice que nunca baje sin nadie. Fermín baja sin nadie. Se lo dije. Ahora lavo los platos.",
		},
		"adventurer-10": {
			name: "Casilda",
			first:
				"Cuanto más bravo el monstruo, más grande el cristal. Todavía no es una teoría: es una lista de precios.",
			second:
				"El capítulo cuatro explica por qué las paredes no se mueven. Por ahora tiene una sola oración.",
			third:
				"Nota al pie: si encontrás algo escrito ahí abajo, leelo dos veces. Alguien tenía apuro.",
		},
	},
	/** What each one prays for, one line and then the other. */
	praying: {
		"adventurer-4": {
			first: "Atenea, no te pido suerte. Te pido que me hagan caso.",
			second: "Digo sus nombres, uno por uno. Cada año tardo más. Me gusta tardar más.",
		},
		"adventurer-5": {
			first: "Le dejé una tarta a Thor. Es un dios grande. La hice con doble masa.",
			second: "Le pedí menos truenos para mañana. Tengo el pan leudando.",
		},
		"adventurer-6": {
			first: "¡Rápido, antes de que se vaya! Hermes no se queda quieto. Por eso nos llevamos bien.",
			second: "Le prometí la mitad de una apuesta. No le dije cuál mitad.",
		},
		"adventurer-7": {
			first: "Pólux tenía un hermano. Uno viene a hablar con alguien que entiende.",
			second: "¿Te molestaría? Uno está pidiendo algo, y le da un poco de vergüenza.",
		},
		"adventurer-8": {
			first: "El altar de Skadi es el lugar más fresco de la ciudad.",
			second: "Ella no habla. Yo tampoco. Buen rezo.",
		},
		"adventurer-9": {
			first:
				"¡Illapa rompe un cántaro en el cielo y eso es la lluvia! Yo también rompí uno. Era un cántaro, nomás.",
			second: "¡Shh! Estoy pidiendo una tormenta. Chiquita. Para practicar.",
		},
		"adventurer-10": {
			first: "Hécate tiene tres caras y ninguna terminó de leer mi borrador.",
			second: "Le pregunto qué camino tomar. Me ilumina los tres. Es una respuesta muy completa.",
		},
	},
};
