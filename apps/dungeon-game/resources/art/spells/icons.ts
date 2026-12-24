/**
 * The icon of each spell for its slot and the menus, sixteen pixels wide. Every one has a shape of its
 * own, so they can be told apart without their colors.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SpellId } from "~/app/services/game/magic/spells";

import type { Drawing } from "../item";
import type { Grid } from "../sprite";

import { FIRE, ICE, LIGHTNING } from "./effect";

const FIREBALL: Grid = [
	"................",
	"..........ooo...",
	".....ooooorrRo..",
	"...oorrrrrrrRRo.",
	"..orrrffffrrrRo.",
	"oorrffffffffrrRo",
	"RRrrfffwwwfffrRo",
	"oorrffwwwwwffrRo",
	"RRrrffwwwwwffrRo",
	"oorrffwwwwwffrRo",
	"..orrffwwwffrRo.",
	".oRRrrffffrrRRo.",
	"..ooRRrrrrrRRo..",
	"....ooRRRRRoo...",
	"......ooooo.....",
	"................",
];

const WALL: Grid = [
	"................",
	".......o........",
	"......oRo.......",
	"..o...oRRo...o..",
	".oRo.oRrRo..oRo.",
	".oRRooRrrRo.oRRo",
	"oRrRoRrrrRooRrRo",
	"oRrrRRrffrRoRrRo",
	"oRrrrrrffrRRrrRo",
	"oRrffrrfffrrrrRo",
	"oRrffrfffffrffRo",
	"oRrfwffwwffrffRo",
	"oRrwwffwwwffwfRo",
	"oRrfwwfwwwfwwrRo",
	".ooooooooooooooo",
	"................",
];

const METEOR: Grid = [
	"..........ooooo.",
	"........ooRRrro.",
	".......oRrrrfo..",
	"......oRrrffro..",
	".....oRrrfffo...",
	"....oRrrfffro...",
	"...ooorfffwo....",
	"..okkkoffwro....",
	".okkkkkowwo.....",
	"okkfkkKkoro.....",
	"okkrfkKKoo......",
	"okkkrrfKo.......",
	"okKkkrKKo.......",
	".oKKkrKo........",
	"..ooKKo.........",
	"....oo..........",
];

const SHARD: Grid = [
	"..............oo",
	"............oowo",
	"..........oowwo.",
	".......ooowwjJo.",
	".....ooiiwwjJo..",
	"....oiiiwwjJJo..",
	"...oiiiwwjJJo...",
	"...oiiwwjJJJo...",
	"..oiiiwjJJJo....",
	"..oiiwjjJJo.....",
	".oiiwjoJJo......",
	".oiwjo.oo..oo...",
	"oiwoo.....oijo..",
	"owo...oo..oJJo..",
	"oo...oiJo..oo...",
	"......oo........",
];

const BLIZZARD: Grid = [
	".......oo.......",
	".oo...owwo...oo.",
	"owwo.oowwoo.owwo",
	"owjwooiwwioowjwo",
	".owjwo.ww.owjwo.",
	"..owjwowwowjwo..",
	".oooowjwwjwoooo.",
	"owwwwwwwwwwwwwwo",
	"ojjjjjwwwwjjjjjo",
	".oooowjwwjwoooo.",
	"..owjwowwowjwo..",
	".owjwo.ww.owjwo.",
	"owjwooiwwioowjwo",
	"owwo.oowwoo.owwo",
	".oo...owwo...oo.",
	".......oo.......",
];

const PRISON: Grid = [
	".......oo.......",
	"......owio......",
	".....owwijo.....",
	".oo.owwwijjo.oo.",
	"owjoowwwijjooiJo",
	"owjowwoijojJoiJo",
	"owjowooooooJoiJo",
	"owjowowoowoJoiJo",
	"owjowooooooJoiJo",
	"owjoiioooojJoiJo",
	"owjoiioooojJoiJo",
	"owjoiooooooJoiJo",
	"owjoiiojjojJoiJo",
	"oijojjjjjjJJojJo",
	".oo.oJJJJJJo.oo.",
	".....oooooo.....",
];

const SPARK: Grid = [
	"................",
	".......oo.......",
	"......oyyo......",
	"......oyyo......",
	"..oo..oyyo..oo..",
	"..oyooywwyooyo..",
	"...oyywwwwyyo...",
	".oooywwwwwwyooo.",
	"oyyyywwwwwwyyyyo",
	".oooywwwwwwyooo.",
	"...oyywwwwyyo...",
	"..oyooywwyooyo..",
	"..oo..oyyo..oo..",
	"......oyyo......",
	".......oo.......",
	"................",
];

const CHAIN: Grid = [
	".ooo............",
	"owyyo...........",
	"oyyYo...........",
	"oyYYwo..........",
	".ooowyo...ooo...",
	"...owyyoowyyo...",
	"....oowyyyyYo...",
	"......oooyYYo...",
	".........owyo...",
	"..ooo...owyo....",
	".owyyo.owyo.....",
	".oyyYyyyyo......",
	".oyYYoooowyo....",
	"..ooo....oowooo.",
	"..........owyyYo",
	"...........oooo.",
];

const STORM: Grid = [
	"................",
	".....oooo.......",
	"...oocccco.oo...",
	"..occcccccocco..",
	".oocccccccccCCo.",
	"occcccccccccCCCo",
	"occcccCCcccCCCCo",
	"oCCCCCCCCCCCCCCo",
	".oooooyyyyoooooo",
	".....oyyyo..oyo.",
	"..oo.oyyyyo.oyo.",
	".oyo.oooyyo..o..",
	".oyo...oyo......",
	"..o....oyo......",
	"......oyo.......",
	"......oo........",
];

/** The icon of each spell. Like the other icons, each pixel is a unit of the game. */
export const SPELL_ICONS: Readonly<Record<SpellId, Drawing>> = {
	fireball: { grid: FIREBALL, palette: FIRE },
	"wall-of-flames": { grid: WALL, palette: FIRE },
	meteor: { grid: METEOR, palette: FIRE },
	shard: { grid: SHARD, palette: ICE },
	blizzard: { grid: BLIZZARD, palette: ICE },
	"ice-prison": { grid: PRISON, palette: ICE },
	spark: { grid: SPARK, palette: LIGHTNING },
	"chain-lightning": { grid: CHAIN, palette: LIGHTNING },
	storm: { grid: STORM, palette: LIGHTNING },
};
