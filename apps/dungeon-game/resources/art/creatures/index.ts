/**
 * Every creature by its id.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { STYLE_DRAWINGS } from "../styles/creatures";

import type { CreatureDrawing } from "./creature";

import { iceWolf } from "./beast/ice-wolf";
import { wolf } from "./beast/wolf";
import { arachne } from "./bosses/arachne";
import { fafnir } from "./bosses/fafnir";
import { fenrir } from "./bosses/fenrir";
import { forerunner } from "./bosses/forerunner";
import { hydra } from "./bosses/hydra";
import { ladon } from "./bosses/ladon";
import { leviathan } from "./bosses/leviathan";
import { lindorm } from "./bosses/lindorm";
import { minotaur } from "./bosses/minotaur";
import { nidhogg } from "./bosses/nidhogg";
import { talos } from "./bosses/talos";
import { TIAMAT_DRAWINGS } from "./bosses/tiamat";
import { typhon } from "./bosses/typhon";
import { castor } from "./castor";
import { groveBear } from "./companions/grove-bear";
import { groveHawk } from "./companions/grove-hawk";
import { groveStag } from "./companions/grove-stag";
import { groveWolf } from "./companions/grove-wolf";
import { cyclops } from "./cyclops";
import { airElemental } from "./elementals/air";
import { energySpirit } from "./elementals/energy";
import { fireElemental } from "./elementals/fire";
import { iceElemental } from "./elementals/ice";
import { lightElemental } from "./elementals/light";
import { shadow } from "./elementals/shadow";
import { thunderElemental } from "./elementals/thunder";
import { hunter } from "./forest/hunter";
import { spider } from "./forest/spider";
import { sprite } from "./forest/sprite";
import { treant } from "./forest/treant";
import { wasp } from "./forest/wasp";
import { golem } from "./forge/golem";
import { imp } from "./forge/imp";
import { salamander } from "./forge/salamander";
import { smithShade } from "./forge/smith-shade";
import { stoneGolem } from "./forge/stone-golem";
import { turret } from "./forge/turret";
import { fallen } from "./frozen/fallen";
import { frostArcher } from "./frozen/frost-archer";
import { wight } from "./frozen/wight";
import { wisp } from "./frozen/wisp";
import { giantSpider } from "./giant-spider";
import { goblin } from "./goblins/goblin";
import { goblinArcher } from "./goblins/goblin-archer";
import { guardian } from "./guardian";
import { ironBeast } from "./iron-beast";
import { eachKingLook } from "./kings/index";
import { livingArmor } from "./living-armor";
import { celestialLlama } from "./llama";
import { eachLordLook } from "./lords/index";
import { marbleWarrior } from "./marble-warrior";
import { risen } from "./risen";
import { crab } from "./ruins/crab";
import { drowned } from "./ruins/drowned";
import { eel } from "./ruins/eel";
import { jelly } from "./ruins/jelly";
import { siren } from "./ruins/siren";
import { standardBearer } from "./standard-bearer";
import { valkyrie } from "./valkyrie";
import { bellringer } from "./wanderers/bellringer";
import { dialTortoise } from "./wanderers/dial-tortoise";
import { geodeMole } from "./wanderers/geode-mole";
import { hollowShepherd } from "./wanderers/hollow-shepherd";
import { lanternMoth } from "./wanderers/lantern-moth";
import { marbleDancer } from "./wanderers/marble-dancer";
import { prismHeron } from "./wanderers/prism-heron";
import { quarryRam } from "./wanderers/quarry-ram";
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
