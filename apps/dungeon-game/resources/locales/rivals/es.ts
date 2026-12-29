/**
 * The words about rivals in Rioplatense Spanish: who has what after a fall, the moment of meeting one
 * again and of beating it, what the town says of them, and their pages in the journal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import titles from "./titles/es";

export default {
	titles,
	/** A foe with its title, before more words and at the end of what is said. */
	titled: "{$name}, {$title},",
	called: "{$name}, {$title}",
	/** What a rival holds, as the end of a sentence. */
	piece: "tu {$item}",
	crystals: "parte de tus cristales",
	and: "{$first} y {$last}",
	/** After a rescue: a new rival, one that won again and grew, what it took then, one that could not grow, and one that went away. */
	stays:
		".input {$gender :string}\n.match $gender\nf {{{$name}, la {$one} que te venció, tiene {$goods}. Te espera en el piso {$floor}.}}\n* {{{$name}, el {$one} que te venció, tiene {$goods}. Te espera en el piso {$floor}.}}",
	again: "{$name} te volvió a vencer, y ahora tiene más fuerza. Se hace llamar {$title}.",
	took: "También se llevó {$goods}.",
	still: "{$who} te volvió a vencer. Sigue esperándote en el piso {$floor}.",
	gone: "{$name} se fue, y lo que tenía quedó en el piso {$floor}.",
	met: "{$who} se acuerda de vos. Tiene {$goods}.",
	/** The same for a slime, which comes back as a king: the first time, and each time it grows. */
	crowned:
		"{$name}, el {$one} que te venció, creció hasta ser un rey limo, y tiene {$goods} adentro. Te espera en el piso {$floor}.",
	larger: "{$name} te volvió a vencer, y ahora es más grande. Se hace llamar {$title}.",
	/** The message as one falls, and under it, small, what came back or who has to be told. */
	banner: {
		fell: "Derrotaste a {$name}",
		goods: "Recuperaste {$goods}",
		many: "Recuperaste {$count} cosas",
		tell: "Contale a {$from}",
	},
	/** What the people of the town say of one. */
	town: {
		neighbor:
			".input {$gender :string}\n.match $gender\nf {{Dicen que hay una {$one} que se llama {$who} en el piso {$floor}. Y que tiene {$goods}.}}\n* {{Dicen que hay un {$one} que se llama {$who} en el piso {$floor}. Y que tiene {$goods}.}}",
		adventurer:
			"Vi a {$who} en el piso {$floor}, con {$goods}. Si le ganás, todo vuelve a ser tuyo. Pero antes descansá.",
		feared:
			"¿{$who} en el piso {$floor}? Yo voy para el otro lado. Te venció tres veces, y todavía tiene {$goods}.",
	},
	journal: {
		title: "Rivales",
		about:
			".input {$rank :number}\n.input {$gender :string}\n.match $rank $gender\n1 f {{Una {$one}. Te venció una vez, y tiene {$goods}. Vencela para recuperar lo tuyo.}}\n1 * {{Un {$one}. Te venció una vez, y tiene {$goods}. Vencelo para recuperar lo tuyo.}}\n2 f {{Una {$one}. Te venció dos veces, y tiene {$goods}. Vencela para recuperar lo tuyo.}}\n2 * {{Un {$one}. Te venció dos veces, y tiene {$goods}. Vencelo para recuperar lo tuyo.}}\n* f {{Una {$one}. Te venció tres veces, y tiene {$goods}. Ya no te va a sacar nada más. Vencela para recuperar lo tuyo.}}\n* * {{Un {$one}. Te venció tres veces, y tiene {$goods}. Ya no te va a sacar nada más. Vencelo para recuperar lo tuyo.}}",
	},
};
