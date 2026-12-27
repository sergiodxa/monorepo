/**
 * The words of the neighbors who ask to be taken to a floor in Rioplatense Spanish: what they ask, why they wanted to
 * come, told once they are there, and what they say on the way, by the moment that brings it up.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { lines } from "../../lines";

export default {
	"neighbor-1": {
		ask: "Quiero ir al piso {$floor}, y no tengo piernas para ir sin compañía. No te voy a decir por qué. Te lo digo allá. ¿Me llevás?",
		accepted: "Te espero al lado de la entrada. Ya sé dónde queda.",
		waiting: "Acá estoy, al lado de la entrada. Llevo cuarenta años de ventaja.",
		arrived:
			"En cada piso que bajábamos, Aurora rayaba nuestros nombres en la pared. Este me faltaba leerlo. Ya está. Subo despacito, no te apures por mí.",
		lines: {
			joined: lines("¿Vamos? Yo marco el paso. Lento.", "Cuarenta años sin bajar. Crujen igual."),
			dark: lines("Antes la oscuridad era más clara.", "¿Seguís ahí? Hablá, que no veo."),
			style: lines("Esta pared la conozco. Creo.", "Acá sí que cambiaron algo. El olor."),
			"foe-near": lines("Ese no estaba en mis tiempos.", "Yo me quedo quieto. Me sale muy bien."),
			boss: lines(
				"A ese no le ganó nadie. Que yo sepa.",
				"En mis tiempos lo saludábamos de lejos.",
			),
			"hero-hurt": lines("¡Eh! ¡Que yo de vos dependo!", "Sentate un rato. Yo siempre digo eso."),
			hurt: lines("¡Ay! Eso me va a doler hasta el otoño.", "¡Epa! ¡Más respeto con los mayores!"),
			kneeling: lines("Me siento un ratito. No por gusto.", "La rodilla. No, la otra."),
			helped: lines("Gracias. Arriba de a poco.", "Qué mano firme. Yo tenía una así."),
			arriving: lines("Es acá. El aire es el mismo.", "Pará. Dejame mirar la pared."),
			leaving: lines(
				"Otra vez sin llegar. Ya van cuarenta años.",
				"Me llevan. Otro día, si queda.",
			),
		},
	},
	"neighbor-2": {
		ask: "Necesito ir al piso {$floor} con este frasco vacío. Es por la masa. No pongas esa cara: por un buen pan se baja más. ¿Me llevás?",
		accepted: "¡Bien! Agarro el frasco y te espero en la entrada.",
		waiting: "Acá estoy, con el frasco. No lo abras.",
		arrived:
			"¿Ves? Abro el frasco y listo. La masa madre se hace con el aire, y este no lo respiró nadie. ¡Va a salir un pan con historia!",
		lines: {
			joined: lines("Frasco, delantal, coraje. Tengo todo.", "Vos adelante. Yo cuido el frasco."),
			dark: lines("Más negro que el fondo del horno.", "No veo ni la punta de mi nariz."),
			style: lines("Acá la masa no levanta ni rezando.", "Qué humedad. La corteza, perdida."),
			"foe-near": lines("¡Ese viene con hambre!", "No soy pan. ¡No soy pan!"),
			boss: lines("¡Con eso se come una panadería!", "Mirá qué bocaza. Ni masticar sabe."),
			"hero-hurt": lines("¡Te estás desarmando como miga!", "¡Comé algo! ¡Tengo un pancito!"),
			hurt: lines("¡Ay! ¡Me amasaron!", "¡Cuidado con el frasco!"),
			kneeling: lines("Me bajé como un bizcochuelo.", "Sostené el frasco. A mí, después."),
			helped: lines("¡Leudé otra vez! Gracias.", "Te ganaste pan para un mes."),
			arriving: lines("¡Este aire! ¡Este es!", "Quieto todo, que abro el frasco."),
			leaving: lines("Vuelvo con el frasco vacío. Qué pena.", "Me voy. El horno no se cuida solo."),
		},
	},
	"neighbor-4": {
		ask: "Quiero ir al piso {$floor}. Sí, yo. No me preguntes dos veces, que a la segunda digo que no. ¿Me llevás? Decime que no. No, decime que sí.",
		accepted: "¿Sí? Ay. Bueno. Voy a la entrada antes de arrepentirme.",
		waiting: "Sigo acá. Conté la puerta de salida nueve veces.",
		arrived:
			"Es... una pared. Años soñando con lo que había acá, y es una pared. Esta noche voy a dormir. Con una lámpara sola, capaz.",
		lines: {
			joined: lines("Voy atrás tuyo. Muy atrás. No tan atrás.", "Traje tres lámparas. Son pocas."),
			dark: lines("Esto es peor que el sótano.", "¿Fuiste vos eso? Decime que fuiste vos."),
			style: lines("Es distinto. Distinto es peor.", "No toques nada. Yo no toco nada."),
			"foe-near": lines("¡Ahí! ¡Ahí, ahí, ahí!", "No me vio. ¿Me vio? Me vio."),
			boss: lines("Eso lo soñé. Era más chico.", "Cierro los ojos. Avisame cuando ya esté."),
			"hero-hurt": lines("¡No te caigas! ¡No sé volver!", "¡Estás sangrando! ¡Me siento yo!"),
			hurt: lines("¡Sabía! ¡Sabía que me iba a pasar!", "¡Ay! ...Ah. Pensé que dolía más."),
			kneeling: lines("Esto lo tenía previsto.", "Decile a mi lámpara que la quise."),
			helped: lines("¿Estoy vivo? ¿Seguro? Mirá bien.", "Gracias. Tiemblo, pero de pie."),
			arriving: lines("¿Es acá? ¿Esto es? ¿Esto solo?", "Llegué. Yo. Al fondo. Yo."),
			leaving: lines(
				"Me llevan a casa. Qué lástima. Qué alivio.",
				"Casi llego. Casi es muchísimo.",
			),
		},
	},
	"neighbor-5": {
		ask: "Llevo esta manta al piso {$floor}. Pesa poco, y yo camino bien. Vos también cuidás a la gente, así que nos vamos a entender. ¿Vamos?",
		accepted: "Entonces dormí primero. Te espero al lado de la entrada, con la manta.",
		waiting: "Aquí estoy. ¿Dormiste? A ver esa cara.",
		arrived:
			"La manta se queda acá, doblada. Alguien se va a caer en este piso, y cuando se despierte, que sepa que en casa piensan en quien baja.",
		lines: {
			joined: lines("Abrigate, que abajo está fresco.", "Despacito. Nadie nos corre. Todavía."),
			dark: lines("Con razón vuelven tan pálidos.", "Dame la mano un segundo. Ya está."),
			style: lines("¿Y acá quién barre?", "Acá nadie dormiría bien."),
			"foe-near": lines("Ese no comió. Se le nota.", "Yo me agacho acá. Vos, tranquilidad."),
			boss: lines("A ese no lo abrigó nadie de chico.", "Qué grandote. Y descalzo."),
			"hero-hurt": lines("¡Mirá cómo estás! ¡Atrás, atrás!", "Esa herida la limpio yo. Después."),
			hurt: lines("¡Ay! No es nada. No me mires así.", "Tengo vendas. Vos seguí mirando adelante."),
			kneeling: lines(
				"Descanso un poquito. Vos no te apures.",
				"Tranquilidad. Me tapo con la manta.",
			),
			helped: lines("Gracias. Se ve que dormiste bien.", "Ya estoy. ¿Y vos? ¿Te duele algo?"),
			arriving: lines("Este rincón está bien. Reparado.", "Acá. Ayudame a doblar la manta."),
			leaving: lines("Me llevo la manta. Otra vez será.", "Vos subí a dormir, ¿me oíste?"),
		},
	},
	"neighbor-6": {
		ask: "Tengo que llevar una flor al piso {$floor}. No puede llevarla otra persona. Prometo no estorbar, y prometo no llorar mucho. ¿Me acompañás?",
		accepted: "Gracias. Corto la más linda y te espero en la entrada.",
		waiting: "Estoy al lado de la entrada. La flor todavía está fresca.",
		arrived:
			"Mi hermana bajó y no volvió, y nadie supo decirme desde qué piso. Así que le dejo una flor en cada uno. Este ya la tiene. Gracias.",
		lines: {
			joined: lines("La flor va en agua. Yo, con vos.", "Týr nos mira. O mira la pared."),
			dark: lines("Acá no abre ninguna flor.", "Ella bajó con menos luz que esto."),
			style: lines("Qué raro. Es casi lindo.", "¿Pasó por acá? Nunca lo voy a saber."),
			"foe-near": lines("No le pises la sombra. Ay, viene.", "Me quedo quieta, como una planta."),
			boss: lines("Ojalá ella no lo haya visto.", "Nunca vi nada tan grande sin raíces."),
			"hero-hurt": lines("¡No! ¡Otra persona no!", "Por favor, volvé un paso. Uno solo."),
			hurt: lines(
				"¡Ay! La flor está bien. Yo, más o menos.",
				"Una espina. Nada más que una espina.",
			),
			kneeling: lines("Me doblé. No me quebré.", "Cuidá la flor, por favor."),
			helped: lines("Gracias. Todavía tengo tallo.", "Me regaste justo a tiempo."),
			arriving: lines("Acá. Al lado de la pared.", "Llegamos. Hablá bajito, por favor."),
			leaving: lines("Entonces este queda sin flor. Por ahora.", "Voy a cortar otra. Y otra."),
		},
	},
};
