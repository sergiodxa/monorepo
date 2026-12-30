/**
 * How high the top of each creature is over its feet, so the signs of what it is about to do go over it
 * without drawing it first.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CreatureId } from "../studio/sheet";

import { STYLE_HEADS } from "../styles/creatures";

import { eachKingLook } from "./kings/index";
import { eachLordLook } from "./lords/index";

/** The height of each creature standing, in units of the game, whatever way it looks. */
export const HEADS: Readonly<Record<CreatureId, number>> = {
	wolf: 24,
	goblin: 24,
	"goblin-archer": 27,
	spider: 25,
	treant: 35,
	sprite: 33,
	wasp: 32,
	hunter: 29,
	eel: 29,
	drowned: 29,
	crab: 24,
	siren: 39,
	jelly: 36,
	golem: 30,
	"stone-golem": 30,
	"fire-elemental": 42,
	"ice-elemental": 44,
	"thunder-elemental": 42,
	"air-elemental": 43,
	"light-elemental": 46,
	shadow: 38,
	salamander: 25,
	imp: 25,
	"smith-shade": 32,
	turret: 37,
	"ice-wolf": 25,
	fallen: 32,
	risen: 25,
	wisp: 36,
	"frost-archer": 28,
	wight: 32,
	bellringer: 49,
	"lantern-moth": 46,
	"quarry-ram": 32,
	"geode-mole": 34,
	"prism-heron": 54,
	"dial-tortoise": 36,
	"marble-dancer": 48,
	"hollow-shepherd": 46,
	"grove-wolf": 24,
	"grove-hawk": 37,
	"grove-bear": 32,
	"grove-stag": 34,
	guardian: 52,
	minotaur: 53,
	arachne: 60,
	hydra: 58,
	talos: 65,
	fenrir: 57,
	fafnir: 117,
	typhon: 124,
	leviathan: 92,
	lindorm: 114,
	nidhogg: 103,
	ladon: 140,
	forerunner: 24,
	"living-armor": 38,
	cyclops: 58,
	"giant-spider": 34,
	"winged-messenger": 34,
	"standard-bearer": 28,
	"marble-warrior": 40,
	castor: 25,
	"celestial-llama": 46,
	valkyrie: 44,
	"energy-spirit": 38,
	"iron-beast": 34,
	...STYLE_HEADS,
	...eachKingLook(({ head }) => head),
	...eachLordLook(({ head }) => head),
	"tiamat-red": 97,
	"tiamat-blue": 82,
	"tiamat-white": 91,
	"tiamat-black": 83,
	"tiamat-green": 95,
};
