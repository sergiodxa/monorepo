/**
 * The texts of magic in English: the spells with the effect each one gains, the menu that shows
 * them and what a grimoire says.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { elementsOf, sendsOf, spellsOf } from "./branches";
import body from "./en/body";
import darkness from "./en/darkness";
import earth from "./en/earth";
import energy from "./en/energy";
import fire from "./en/fire";
import forge from "./en/forge";
import ice from "./en/ice";
import illusion from "./en/illusion";
import light from "./en/light";
import lightning from "./en/lightning";
import metal from "./en/metal";
import nature from "./en/nature";
import necromancy from "./en/necromancy";
import portals from "./en/portals";
import protection from "./en/protection";
import runes from "./en/runes";
import sound from "./en/sound";
import threads from "./en/threads";
import war from "./en/war";
import water from "./en/water";
import wind from "./en/wind";

/** The texts of each branch. */
const BRANCHES = {
	fire,
	ice,
	lightning,
	wind,
	earth,
	light,
	darkness,
	necromancy,
	nature,
	runes,
	illusion,
	forge,
	water,
	threads,
	portals,
	war,
	protection,
	body,
	sound,
	energy,
	metal,
};

export default {
	/** The first time each thing matters, beside its button. */
	lessons: {
		cast: "Cast {$spell}",
		chant: "Chant {$spell}: it leaves at the end",
		send: sendsOf(BRANCHES),
		hold: "Hold to aim, let go to cast",
		drag: "Drag from the button to aim",
		aim: "Aim while you walk",
		read: "Read your grimoire in the inventory",
	},
	controls: { spells: "Cast (hold to aim)", aim: "Aim your spells", stick: "Right stick" },
	back: "Go back",
	title: "Spells",
	grimoire: "Grimoire",
	empty: "Free",
	/** What to do in the list of spells, and what to do once one is picked. */
	move: "Choose a spell to change its button.",
	moveTo: "Choose the button you want it on.",
	/** What the keeper of the shop says of the grimoire of the next day. */
	tomorrow:
		"Don't tell anyone, but tomorrow I'm getting a grimoire: {$spell}. I read the cover. Only the cover!",
	/** Whether Healing can still treat a wound on the floor the character is on. */
	mends: {
		ready: "It can still treat a wound on this floor.",
		used: "It has already treated a wound on this floor.",
	},
	toRead: "Read it to learn the spell.",
	level: "Level {$level}",
	next: "At level {$level}: {$effect}",
	complete: "It has all its effects. Only its damage grows now.",
	cost: "Mana {$mana}",
	/** What a spell that goes on while its button is held takes. */
	costEach: "Mana {$mana} a second",
	cooldown: "Wait {$seconds} s",
	chant: "It takes time to chant. A roll or a wound cuts it short.",
	learn: "Learn {$spell}",
	learned: "You learned {$spell}.",
	known: "You already know {$spell}.",
	full: "You can hold three spells. Forget one to learn {$spell}.",
	forget: "Forget {$spell}, level {$level}",
	forgetTitle: "Forget {$spell}?",
	forgetNote: "You will lose everything you trained. Learning it again starts from level 1.",
	forgetConfirm: "Forget it and learn {$spell}",
	nobodyToRaise: "Nobody to raise yet: beat a foe first.",
	improved: "{$spell} is now level {$level}.",
	improvedEffect: "{$spell} is now level {$level}. {$effect}",
	elements: elementsOf(BRANCHES),
	ranks: { basic: "Basic", advanced: "Advanced", superior: "Superior", ancestral: "Ancestral" },
	spells: spellsOf(BRANCHES),
};
