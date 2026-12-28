/**
 * What everybody says in Rioplatense Spanish about the adventurer who did not come back, from the morning
 * they are missed until long after, and the chapters told differently without them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The chapters of a story that speak of somebody, for when they are gone. */
export const without = {
	"adventurer-3": {
		"chapter-2": {
			first: "Con Inti bajamos once años, siempre a la par. Un día subí yo, y eso fue todo.",
			second:
				"Amaru era la familia que dejó Inti. Todavía pongo dos platos. Todavía quemo la sopa.",
		},
		"chapter-3": {
			first: "Le dije que no a Amaru tantas veces que dejó de preguntarme. Ese no lo devolvería.",
			second: "Inti decía que cuido puertas que nadie quiere romper. La mía hoy la dejé abierta.",
		},
		"chapter-4": {
			first: "Bajé hasta el fuego del piso tres y dejé dos tazas. Una para Inti, otra para Amaru.",
			second:
				"Después tomé la mía y volví. Volver también es una promesa. Alguien la tiene que cumplir.",
		},
	},
	"adventurer-4": {
		"chapter-3": {
			first: "El primer banco de la escuela tiene un nombre tallado: Amaru. Es el mejor lugar.",
			second:
				"Quien se sienta ahí tiene una regla más que el resto. Hay que volver a casa dos veces.",
		},
	},
};

export default {
	notices: {
		missing: "{$name} bajó y no volvió. En el Gremio están preguntando.",
		fresh: "Hay huellas frescas en el piso. Alguien anda por acá, y camina mal.",
		old: "Hay huellas en el piso, de hace varios días. Solamente entran.",
	},
	/** The keeper of the Guild. */
	guild: {
		missing:
			"{$name} no firmó la vuelta. Bajaba al piso {$from}, al {$to} como mucho. Llevate una poción.",
		saved: "{$name} firmó la vuelta. Una letra espantosa. Es el mejor renglón del libro.",
		gone: "No taché el nombre de {$name}. No lo voy a tachar. La tinta también es para esto.",
	},
	/** The one who did not come back, as they are found. */
	found: {
		"adventurer-1":
			"Ragnar está contra la pared, con una mano en las costillas. «Piso {$floor}. ¿Viste? Esta vez es verdad.»",
		"adventurer-5":
			"Bosco está en el suelo, al lado de una olla fría hace días. «Le traje sopa a alguien. Llegó a casa. Yo no.»",
		"adventurer-7":
			"Tadeo intenta pararse para saludarte, y no puede. «Disculpá. Me encontrás un poco desprolijo.»",
		"adventurer-9":
			"Amaru abraza una lámpara casi apagada. «Conté hasta mil. Nueve veces. Sabía que iba a venir alguien.»",
	},
	needs: "Con una poción, {$name} podría volver a casa.",
	lacks: "No tenés pociones en el cinturón. Podés volver con una, pero no dentro de muchos días.",
	give: "Darle una poción",
	leave: "Todavía no",
	/** What they say once they can walk. */
	thanks: {
		"adventurer-1":
			"Ragnar la toma de un trago. «No cuentes que lloré. Contá que había un dragón.» Y encara para arriba, despacio.",
		"adventurer-5":
			"«Le falta sal», dice Bosco, y se ríe, y se levanta. «Me voy a casa. Y vos, comé algo.»",
		"adventurer-7":
			"Tadeo toma, hace una reverencia y casi se cae. «Gracias. Uno conoce el camino. Lo va a hacer muy despacio.»",
		"adventurer-9":
			"Amaru la toma y te abraza sin preguntar. «¡Puedo caminar! No le digas a Fermín lo de contar.»",
	},
	/** What the character finds after too many days. */
	remains: {
		"adventurer-1":
			"Ragnar, y un mapa doblado muchas veces. Este piso tiene una X. La puerta de enfrente está abierta.",
		"adventurer-5":
			"Bosco, el gran martillo y una olla bien limpia. Esa sopa era para alguien que sí volvió a casa.",
		"adventurer-7":
			"Los guantes de Tadeo están doblados uno sobre el otro. Abajo hay una nota: «Disculpen la molestia».",
		"adventurer-9":
			"Amaru se quedó abrazando una lámpara chiquita. La pared está llena de rayitas, de a diez.",
	},
	notes: {
		thanks: "{$name} va camino a casa.",
		remains: "Te ocupás de que {$name} vuelva a casa. Acá abajo no se queda nadie.",
	},
	/** What the one who was helped says the next time. */
	back: {
		"adventurer-1":
			"¿Sabés qué vi cuando entraste? Nada. Tenía los ojos cerrados. Lo estoy contando así, tal cual.",
		"adventurer-5": "Me diste tu poción. Sentate. No, sentate. La sopa no la pagás nunca más.",
		"adventurer-7": "Uno tenía lista una despedida. Era muy cortés. Gracias por interrumpirla.",
		"adventurer-9": "¡No tenía miedo! Bueno, sí. Un montón. Después hubo una luz, y era la tuya.",
	},
	/** Whoever was closest to them. */
	friend: {
		missing: {
			"adventurer-1":
				"Ragnar se llevó mi mapa del piso {$floor}. Tanto cuento, y esta vez era cierto. Por favor. Llevá una poción.",
			"adventurer-5":
				"Bosco fue al piso {$floor} a darle de comer a alguien que no podía salir. Obvio. Llevá una poción y corré.",
			"adventurer-7":
				"Tadeo me preguntó cómo ir al piso {$floor}. Con tanta educación que no pregunté por qué. ¡Una poción, rápido!",
			"adventurer-9":
				"Amaru dejó una nota: piso {$floor}. Con un ojo solo, yo sería otra carga. Andá, por favor. Llevá una poción.",
		},
		saved: {
			"adventurer-1":
				"Ragnar me devolvió el mapa, con una X de verdad. Lo voy a enmarcar. No se lo cuentes. Gracias.",
			"adventurer-5":
				"Bosco pidió perdón por la tardanza y después cocinó para cuarenta. Comí dos veces. Gracias.",
			"adventurer-7":
				"Tadeo me mandó una tarjeta de agradecimiento. Y otra por la primera. A vos te van a llegar cuatro.",
			"adventurer-9":
				"Amaru duerme. Ya fui a mirar tres veces. Te hice sopa. Se quemó. Es de la buena.",
		},
		gone: {
			"adventurer-1":
				"Ragnar llegó hasta ahí de verdad. Puse la X en mi mapa. Tendría que haberle dicho que me gustaban sus cuentos.",
			"adventurer-5":
				"Bosco bajó a ayudar. Es la única lección que nunca tuve que dar. Ahora hay un cucharón colgado en el patio.",
			"adventurer-7":
				"Llevé la carta de Tadeo a la ciudad de abajo. La cara que la leyó era igual a la de Tadeo.",
			"adventurer-9":
				"A mí me sacó Inti. Yo no pude hacerlo por Amaru. Sentate un rato. No hace falta que digas nada.",
		},
	},
	/** Everybody else. */
	everyone: {
		missing: {
			"adventurer-1":
				"{$name} no volvió. Yo cuento esa historia sobre mí todo el tiempo. Hoy no me hace gracia.",
			"adventurer-2":
				"{$name} no volvió. Preguntá los pisos en el Gremio, y marcá la salida antes de buscar.",
			"adventurer-3": "{$name} sigue ahí abajo. Llevá una poción. No para vos: para {$name}.",
			"adventurer-4":
				"{$name} faltó a la primera clase: volver a casa. Llevá una poción y dásela ahí abajo.",
			"adventurer-5":
				"Le guardo el plato caliente a {$name}. Llevá una poción, que las mías son solamente sopa.",
			"adventurer-6":
				"Nadie quiere apostar sobre {$name}. Así me doy cuenta de que es serio. ¡Corré!",
			"adventurer-7": "{$name} no regresó. A uno hoy le cuesta ser amable.",
			"adventurer-8": "{$name}. Bajó. No subió. Yo una vez tardé. Vos no tardes.",
			"adventurer-9":
				"{$name} no volvió y cuando entro se callan todos. Así me doy cuenta de que es grave.",
			"adventurer-10":
				"{$name} no firmó la vuelta. Con una herida se aguanta una semana. Prefiero no comprobarlo.",
			"adventurer-11":
				"{$name} no volvió. Colgué una cinta en la escalera. No se movió en todo el día.",
			"adventurer-12": "Le puse un plato a {$name}. Llevá una poción, mi vida, y pisá despacito.",
			"adventurer-13":
				"Hay una lámpara en la ventana para {$name}. No la voy a apagar. Llevá una poción, por favor.",
			"adventurer-14":
				"El cuervo no trajo nada de {$name}. Eso es bueno. Apurate, mientras sea bueno.",
			"adventurer-15": "No cavé nada para {$name}, ni pienso. Llevá una poción, por favor.",
			"adventurer-16":
				"Estoy despejando la escalera, para que {$name} encuentre el camino abierto. Alguien tiene que bajar a avisarle.",
			"adventurer-17":
				"Esta noche conté en el Gremio. Falta {$name}. Llevá una poción, y andá ahora.",
			"adventurer-18":
				"Tallé el piso de {$name} en la piedra de la escalera. Leelo, agarrá una poción y corré.",
			"adventurer-19":
				"{$name} no volvió, y esta vez no actúa nadie. Llevá una poción. Por favor, apurate.",
			"adventurer-20":
				"La lámpara de {$name} la hice yo. Anda una semana, y después se para. Llevá una poción. Dale.",
			"adventurer-21":
				"En mi barco nadie sale hasta que están todos a bordo. Falta {$name}. Llevá una poción, y corré.",
		},
		saved: {
			"adventurer-1":
				"¡{$name} volvió! Lo voy a contar tantas veces que voy a terminar habiendo estado ahí.",
			"adventurer-2":
				"{$name} volvió. Puse una banderita en el mapa, justo donde llegaste a tiempo.",
			"adventurer-3": "Bajaste por {$name}. Una vez alguien lo hizo por mí. Sé lo que pesa.",
			"adventurer-4": "{$name} volvió a casa. Un diez. Para vos, digo. {$name} repite el año.",
			"adventurer-5":
				"{$name} se tomó tres platos de sopa. ¡Tres! Para vos siempre hay uno. Siempre.",
			"adventurer-6":
				"¡Aposté todo a que traías a {$name}! No se lo dije a nadie. Es de mala suerte.",
			"adventurer-7":
				"Uno le dio la mano a {$name} y se olvidó de medir la fuerza. ¿Me darías la tuya?",
			"adventurer-8": "Buscaste. Encontraste. Entonces se puede. Bien.",
			"adventurer-9":
				"¡Trajiste a {$name}! Le pregunté cómo fue y lo único que me dio fue un abrazo.",
			"adventurer-10":
				"{$name} firmó la vuelta. Agregué una nota al pie con tu nombre. Es la mejor del libro.",
			"adventurer-11": "¡{$name} volvió! Remonté el barrilete para que se enterara todo el pueblo.",
			"adventurer-12": "{$name} se comió seis papas. ¡Seis! Ahora sí creo que volvió a casa.",
			"adventurer-13": "¡{$name} volvió! ¡Buen día! Ya sé que es de noche. Buen día igual.",
			"adventurer-14":
				"Le miré las heridas a {$name}. Llegaste a tiempo. Yo sé cómo se ve cuando no.",
			"adventurer-15": "{$name} pasó y vio mi pala en su rincón. Ahí se queda. Qué lindo.",
			"adventurer-16": "{$name} volvió por el camino que despejé. Nunca me gustó tanto barrer.",
			"adventurer-17":
				"¡{$name} volvió! Conté dos veces, y me dio lo mismo. Ya podés dormir. Yo también.",
			"adventurer-18":
				"¡{$name} volvió! Tuve que tallar otra piedra. Nunca me dio tanto gusto arruinar una.",
			"adventurer-19": "¡{$name} volvió a casa! Lloré. De verdad. A propósito no me sale nunca.",
			"adventurer-20":
				"¡{$name} volvió! Revisé cada tornillo. Están todos. Quiero decir, {$name} está bien.",
			"adventurer-21":
				"¡{$name} volvió! Toqué la campana del barco tan fuerte que se cortó la soga. ¡Todos a bordo!",
		},
		gone: {
			"adventurer-1": "De {$name} cuento solamente las historias verdaderas. Alcanzan.",
			"adventurer-2":
				"El piso de {$name} lo dejo en blanco en mis mapas. No hace falta dibujar todo.",
			"adventurer-3": "En el Gremio ahora sobra una lámpara. La prendo igual, por {$name}.",
			"adventurer-4": "Leí el nombre de {$name} en el patio. Contestaron todos: presente.",
			"adventurer-5":
				"Le sigo sirviendo el plato a {$name}. Sentate al lado, si querés. Es buen lugar.",
			"adventurer-6": "Tengo un paquete para {$name}. No lo devuelvo. Lo llevo conmigo. No pesa.",
			"adventurer-7":
				"Uno preparó muchas palabras para {$name}. Al final dijo una sola cosa: fue un honor.",
			"adventurer-8": "{$name} también. Quedate acá un rato. No hace falta hablar.",
			"adventurer-9": "Sigo juntando chistes para {$name}. Tengo once. Si querés, te cuento uno.",
			"adventurer-10":
				"{$name} era una nota al pie. Le hice un capítulo. Es corto. Es el que me salió bien.",
			"adventurer-11": "Hoy casi no hay viento. Le conté lo de {$name}. Que se tome su tiempo.",
			"adventurer-12": "Planté una por {$name}. Cuando brote, vamos a tener dónde sentarnos.",
			"adventurer-13":
				"La lámpara de {$name} sigue prendida. Es la primera que limpio, todos los días.",
			"adventurer-14":
				"El cuervo me trajo un botón de {$name}. Lo cosí del lado de adentro de mi abrigo.",
			"adventurer-15":
				"Le elegí un buen lugar a {$name}, a la sombra. Paso a la tardecita y le cuento las novedades.",
			"adventurer-16":
				"Hice una bisagra con el nombre de {$name}, para la puerta del Gremio. Esa no se cierra nunca.",
			"adventurer-17": "A {$name} lo sigo contando. Ya sé que la cuenta está mal. La prefiero así.",
			"adventurer-18":
				"Tallé el nombre de {$name} sin ninguna falta. Se lo hice revisar a tres personas.",
			"adventurer-19": "Iba a decir algo ingenioso sobre {$name}. No tengo nada. Es la verdad.",
			"adventurer-20":
				"Hice un pájaro para {$name}. No canta. Probé, y le volví a sacar la canción.",
			"adventurer-21":
				"Puse una vela en el agua para {$name}. Me quedé mirándola hasta que no la vi más.",
		},
	},
};
