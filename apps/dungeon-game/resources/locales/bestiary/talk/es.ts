/**
 * What the people of the town tell of the foes below, in Rioplatense Spanish: how each one begins, and what neighbors
 * and adventurers say of a floor, a weakness, a resistance or an immunity; nothing gives the character a gender.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	neighbor: {
		floor: {
			first: "Mi primo vio {$many} en el piso {$floor}. Dice que eran más grandes que la iglesia.",
			second: "En el piso {$floor} hay {$many}. Se oyen desde mi casa.",
			third: "¿Querés ver {$many}? En el piso {$floor} sobran. Yo paso.",
		},
		weak: {
			first: "Mi primo se cruzó con {$many} y jura que no soportan {$type}.",
			second:
				".input {$gender :string}\n.match $gender\nf {{Las {$many} le tienen terror a una sola cosa. Odian {$type}.}}\n* {{Los {$many} le tienen terror a una sola cosa. Odian {$type}.}}",
			third:
				".input {$gender :string}\n.match $gender\nf {{Contra las {$many}, probá con {$type}. A mi primo le funcionó.}}\n* {{Contra los {$many}, probá con {$type}. A mi primo le funcionó.}}",
		},
		resists: {
			first:
				".input {$gender :string}\n.match $gender\nf {{Mi primo dice que las {$many} casi no sienten {$type}.}}\n* {{Mi primo dice que los {$many} casi no sienten {$type}.}}",
			second:
				".input {$gender :string}\n.match $gender\nf {{Las {$many} aguantan {$type} como si nada.}}\n* {{Los {$many} aguantan {$type} como si nada.}}",
			third:
				".input {$gender :string}\n.match $gender\nf {{Con {$type} no les hacés casi nada a las {$many}.}}\n* {{Con {$type} no les hacés casi nada a los {$many}.}}",
		},
		immune: {
			first:
				".input {$gender :string}\n.match $gender\nf {{Las {$many} ni sienten {$type}. Nada de nada.}}\n* {{Los {$many} ni sienten {$type}. Nada de nada.}}",
			second:
				".input {$gender :string}\n.match $gender\nf {{Las {$many} se tragan {$type} y piden más. Lo vio mi primo.}}\n* {{Los {$many} se tragan {$type} y piden más. Lo vio mi primo.}}",
			third:
				".input {$gender :string}\n.match $gender\nf {{Con {$type}, las {$many} ni se despeinan.}}\n* {{Con {$type}, los {$many} ni se despeinan.}}",
		},
	},
	adventurer: {
		floor: {
			first: "Vi {$many} en el piso {$floor}.",
			second: "En el piso {$floor} hay {$many}. Andá con cuidado.",
			third: "Si buscás {$many}, bajá al piso {$floor}.",
		},
		weak: {
			first:
				".input {$gender :string}\n.match $gender\nf {{La {$one} no soporta {$type}. Ya lo probé.}}\n* {{El {$one} no soporta {$type}. Ya lo probé.}}",
			second: "Si te cruzás con {$many}, usá {$type} y no des vueltas.",
			third:
				".input {$gender :string}\n.match $gender\nf {{Contra las {$many} usá {$type}. No falla.}}\n* {{Contra los {$many} usá {$type}. No falla.}}",
		},
		resists: {
			first: "¿Vas a pelear con {$many}? Guardate {$type} para otra pelea.",
			second:
				".input {$gender :string}\n.match $gender\nf {{Las {$many} aguantan muy bien {$type}. Llevá otra cosa.}}\n* {{Los {$many} aguantan muy bien {$type}. Llevá otra cosa.}}",
			third: "Probé {$type} contra {$many}. No les hice casi nada.",
		},
	},
	things: {
		slash: "el filo",
		pierce: "las puntas",
		blunt: "los golpes de martillo",
		fire: "el fuego",
		ice: "el hielo",
		lightning: "los rayos",
		wind: "el viento",
		earth: "la tierra",
		light: "la luz",
		darkness: "la oscuridad",
		water: "el agua",
		energy: "la energía",
	},
	openers: {
		neighbors: {
			"neighbor-1": {
				first: "En mis tiempos esto lo sabía cualquiera.",
				second: "Anotá, que de memoria ando bien.",
			},
			"neighbor-2": {
				first: "Mientras amaso, escucho de todo.",
				second: "Me lo contó alguien que vino por pan.",
			},
			"neighbor-3": {
				first: "¡Me lo contaron en secreto! No le digas a mi mamá.",
				second: "¡Yo sé algo que vos no!",
			},
			"neighbor-4": {
				first: "Desde que me enteré de esto no duermo.",
				second: "No pienso ir a comprobarlo.",
			},
			"neighbor-5": {
				first: "Vení, que esto te va a interesar.",
				second: "Esto lo sabe todo el pueblo.",
			},
			"neighbor-6": {
				first: "Mientras riego las flores me entero de todo.",
				second: "Me lo contaron en la iglesia, así que debe ser cierto.",
			},
			"neighbor-7": {
				first: "Esto lo medí. Dos veces.",
				second: "Vino con un cliente. Me lo guardé.",
			},
			"neighbor-8": {
				first: "Acercate. Es un secreto chiquito.",
				second: "A esto lo miré muy bien.",
			},
		},
		adventurers: {
			"adventurer-1": "Esta vez no exagero.",
			"adventurer-2": "Lo tengo marcado en el mapa.",
			"adventurer-3": "Esto me costó una armadura.",
			"adventurer-4": "Anotá, que esto va en el examen.",
			"adventurer-5": "Te lo cuento mientras se enfría el pan.",
			"adventurer-6": "Esto te lo cuento gratis.",
			"adventurer-7": "Si me permitís un consejo.",
			"adventurer-8": "Escuchá.",
			"adventurer-9": "¡Lo vi yo! ¡Con los ojos abiertos!",
			"adventurer-10": "Está en el capítulo seis.",
			"adventurer-11": "Me lo trajo el viento. Bueno, yo también estaba.",
			"adventurer-12": "Escuchame bien, mi vida.",
			"adventurer-13": "Con buena luz se ve todo.",
			"adventurer-14": "El cuervo lo vio primero.",
			"adventurer-15": "Me lo confirmaron varios. Ya no están.",
			"adventurer-16": "Lo aprendí despejando el camino.",
			"adventurer-17": "Lunes salió corriendo, pero yo miré.",
			"adventurer-18": "Esto merece una piedra.",
			"adventurer-19": "Por una vez, esto es verdad.",
			"adventurer-20": "Lo medí dos veces.",
			"adventurer-21": "Lo vi desde la proa.",
		},
	},
};
