/**
 * The gems of the dungeon in Rioplatense Spanish: what they are, what improving a piece with them asks, and
 * how Bruno explains them the first time.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	name: ".input {$count :number}\n.match $count\none {{Gema}}\n* {{{$count} gemas}}",
	about:
		"Un pedazo del dungeon que todavía late. Para usarla, elegí acá una pieza de tu equipo. Nadie las compra.",
	first: "Para usarla, elegí una pieza en tu inventario. Bruno sabe más de esto.",
	improve:
		".input {$count :number}\n.match $count\none {{Mejorar con {$count} gema}}\n* {{Mejorar con {$count} gemas}}",
	/** Why a piece in the inventory cannot be improved now, or not any more. */
	short:
		".input {$cost :number}\n.match $cost\none {{Mejorarlo lleva {$cost} gema. Tenés {$has}.}}\n* {{Mejorarlo lleva {$cost} gemas. Tenés {$has}.}}",
	danger: "Las gemas piden calma: con un enemigo despierto, no.",
	current: "Las gemas no tienen más para darle hasta que bajes más hondo.",
	/** What a piece says right after it was improved. */
	improved: "Listo: ahora es {$rarity}, para el piso {$floor}.",
	updated: "Listo: ahora es como si fuera del piso {$floor}.",
	/** Why an improved piece sells for what it did. */
	price: "Quien lo compra te paga lo que era antes de las gemas.",
	title: "Mejorar: {$item}",
	rarity: "De {$from} a {$to}.",
	floor: "Era del piso {$from}. Va a quedar como si fuera del piso {$to}.",
	sure: "Además suma {$effect}: {$about}",
	pick: "¿Qué propiedad le sumás?",
	back: "Volver",
	ask: {
		title:
			".input {$count :number}\n.match $count\none {{¿Gastar {$count} gema?}}\n* {{¿Gastar {$count} gemas?}}",
		has: "Tenés {$has}. No se puede deshacer.",
		picked: "{$item}: de {$from} a {$to}, con {$effects}.",
		floor: "{$item}: como si fuera del piso {$to}. No cambia de rareza.",
		confirm: "Gastar",
		cancel: "Ahora no",
	},
	/** What Bruno tells about the first one. */
	bruno: {
		opens: "¿Eso es una gema? A ver. Es un pedazo del dungeon mismo. ¿Lo sentís? Todavía late.",
		what: "Es para usar, no para vender",
		whatNote: "Los cristales que dejan los enemigos se venden. Esto no te lo compra nadie. Ni yo.",
		quality: "Mejora lo que llevás",
		qualityNote:
			"Con {$uncommon}, una pieza pasa a Poco común; con {$rare} más, a Raro; con {$epic} más, a Épico. De ahí no pasa. Cada vez elegís una de dos propiedades.",
		floor: "Y lo pone al día",
		floorNote:
			"Queda como si fuera del piso más hondo al que llegaste. Si ya es Épico o mejor, con {$update} alcanza para eso.",
		how: "Elegí la pieza en tu inventario, sin enemigos despiertos cerca. No falla nunca.",
		leave: "Gracias, Bruno",
	},
};
