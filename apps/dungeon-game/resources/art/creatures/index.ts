/**
 * Every creature by its id.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { STYLE_DRAWINGS } from "../styles/creatures";

import type { CreatureDrawing } from "./creature";

import { iceWolf, wolf } from "./beast";
import { fafnir } from "./bosses/fafnir";
import { fenrir } from "./bosses/fenrir";
import { forerunner } from "./bosses/forerunner";
import { minotaur, talos } from "./bosses/giants";
import { ladon } from "./bosses/ladon";
import { leviathan } from "./bosses/leviathan";
import { lindorm } from "./bosses/lindorm";
import { arachne, hydra } from "./bosses/monsters";
import { nidhogg } from "./bosses/nidhogg";
import { TIAMAT_DRAWINGS } from "./bosses/tiamat";
import { typhon } from "./bosses/typhon";
import { castor } from "./castor";
import { groveBear, groveHawk, groveStag, groveWolf } from "./companions";
import { cyclops } from "./cyclops";
import { airElemental } from "./elementals/air";
import { energySpirit } from "./elementals/energy";
import { fireElemental } from "./elementals/fire";
import { iceElemental } from "./elementals/ice";
import { lightElemental } from "./elementals/light";
import { shadow } from "./elementals/shadow";
import { thunderElemental } from "./elementals/thunder";
import { hunter, spider, sprite, treant, wasp } from "./forest";
import { golem, imp, salamander, smithShade, stoneGolem, turret } from "./forge";
import { fallen, frostArcher, wight, wisp } from "./frozen";
import { giantSpider } from "./giant-spider";
import { goblin, goblinArcher } from "./goblins";
import { guardian } from "./guardian";
import { ironBeast } from "./iron-beast";
import { eachKingLook } from "./kings/index";
import { livingArmor } from "./living-armor";
import { celestialLlama } from "./llama";
import { eachLordLook } from "./lords/index";
import { marbleWarrior } from "./marble-warrior";
import { risen } from "./risen";
import { crab, drowned, eel, jelly, siren } from "./ruins";
import { standardBearer } from "./standard-bearer";
import { valkyrie } from "./valkyrie";
import { bellringer, lanternMoth, quarryRam } from "./wanderers";
import { dialTortoise, geodeMole, prismHeron } from "./wanderers-beasts";
import { hollowShepherd, marbleDancer } from "./wanderers-figures";
import { wingedMessenger } from "./winged-messenger";

/** The drawing of each creature. */
export const CREATURES = {
	wolf,
	goblin,
	"goblin-archer": goblinArcher,
	spider,
	treant,
	sprite,
	wasp,
	hunter,
	eel,
	drowned,
	crab,
	siren,
	jelly,
	golem,
	"stone-golem": stoneGolem,
	"fire-elemental": fireElemental,
	"ice-elemental": iceElemental,
	"thunder-elemental": thunderElemental,
	"air-elemental": airElemental,
	"light-elemental": lightElemental,
	shadow,
	salamander,
	imp,
	"smith-shade": smithShade,
	turret,
	"ice-wolf": iceWolf,
	fallen,
	risen,
	wisp,
	"frost-archer": frostArcher,
	wight,
	bellringer,
	"lantern-moth": lanternMoth,
	"quarry-ram": quarryRam,
	"geode-mole": geodeMole,
	"prism-heron": prismHeron,
	"dial-tortoise": dialTortoise,
	"marble-dancer": marbleDancer,
	"hollow-shepherd": hollowShepherd,
	"grove-wolf": groveWolf,
	"grove-hawk": groveHawk,
	"grove-bear": groveBear,
	"grove-stag": groveStag,
	guardian,
	minotaur,
	arachne,
	hydra,
	talos,
	fenrir,
	fafnir,
	typhon,
	leviathan,
	lindorm,
	nidhogg,
	ladon,
	forerunner,
	"living-armor": livingArmor,
	cyclops,
	"giant-spider": giantSpider,
	"winged-messenger": wingedMessenger,
	"standard-bearer": standardBearer,
	"marble-warrior": marbleWarrior,
	castor,
	"celestial-llama": celestialLlama,
	valkyrie,
	"energy-spirit": energySpirit,
	"iron-beast": ironBeast,
	...STYLE_DRAWINGS,
	...eachKingLook(({ drawing }) => drawing),
	...eachLordLook(({ drawing }) => drawing),
	...TIAMAT_DRAWINGS,
} as const satisfies Record<string, CreatureDrawing>;
