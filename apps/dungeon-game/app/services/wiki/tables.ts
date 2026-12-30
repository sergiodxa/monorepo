/**
 * The tables the texts of the wiki can ask for with `{{table name}}`: the ones about the character here, and
 * the ones about gear and prices beside it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { markdownTable } from "@sdxc/wiki";

import type { DamageType } from "~/app/services/game/damage";
import type { Knobs } from "~/app/services/game/growth/effects";
import type { SkillId } from "~/app/services/game/growth/skills";
import type { SpellId } from "~/app/services/game/magic/spells";
import type { FoeSpecies } from "~/app/services/game/types";
import type { GodId } from "~/app/services/game/types";
import type { StratumId } from "~/app/services/game/world/types";

import { ALLIES } from "~/app/services/game/allies/kinds/index";
import {
	DAMAGE_TYPES,
	damageOfSpell,
	followsWeapon,
	WEAPON_DAMAGE,
} from "~/app/services/game/damage";
import { BLESSINGS } from "~/app/services/game/economy/state";
import { hasBar } from "~/app/services/game/foes/bosses";
import { createFoe } from "~/app/services/game/foes/create";
import { isHomeless } from "~/app/services/game/foes/guardian";
import { SPECIES as STATS } from "~/app/services/game/foes/species";
import { powerOf, toughnessOf } from "~/app/services/game/foes/state";
import { BLOWS } from "~/app/services/game/growth/balance";
import { amountOf, featsOf } from "~/app/services/game/growth/feats";
import { SKILL_IDS, SKILLS } from "~/app/services/game/growth/skills";
import { UNIQUE_SKILLS } from "~/app/services/game/growth/types";
import { foodOf } from "~/app/services/game/life/chains";
import { statsAt, SPELLBOOK, SPELLS } from "~/app/services/game/magic/spells";
import { ATTRIBUTES } from "~/app/services/game/progress";
import { GODS } from "~/app/services/game/types";
import { SPECIES, WEAPON_KINDS } from "~/app/services/game/types";
import { HITS, NOISE } from "~/app/services/game/weapons/noise";
import { STRATA } from "~/app/services/game/world/types";

import type { Writing } from "./words";

import { natureOf, stratumOf } from "./enemies";
import {
	bagsTable,
	crystalsTable,
	depthPricesTable,
	branchObjectsList,
	focusesTable,
	grimoiresTable,
	homesTable,
	dragonSetsTable,
	queenSetTable,
	godSetsTable,
	kingSetsTable,
	legendaryTable,
	materialsByFloorTable,
	materialsTable,
	mythicTable,
	trophiesTable,
	partsTable,
	propertiesTable,
	raritiesByFloorTable,
	raritiesTable,
	repairsTable,
	standingsTable,
	weaponsTable,
} from "./gear-tables";
import { homeOf, styleLink } from "./styles";
import { capitalized, linkTo, spellTitleOf, written } from "./words";

/** What a skill about certain blows multiplies their power by, which its entry in the engine leaves out. */
const BLOW_SKILLS: Readonly<Partial<Record<SkillId, number>>> = {
	"final-cut": BLOWS.finalCut.power,
	"true-flight": BLOWS.trueFlight,
	"many-hands": 1 + BLOWS.manyHands.each,
	riposte: BLOWS.riposte.power,
	"cold-start": BLOWS.coldStart,
	"giant-slayer": BLOWS.giantSlayer,
};

/** The knobs of a skill that add points instead of multiplying. */
const ADDED: ReadonlySet<string> = new Set<keyof Knobs>(["parryStamina", "camp", "beltPotions"]);

/** How much a skill changes, with its sign: a share of what it was, or points. */
function changeOf(skill: SkillId, { language }: Writing): string {
	let { always, surrounded, wounded } = SKILLS[skill] as (typeof SKILLS)[SkillId] & {
		always?: Partial<Knobs>;
		surrounded?: Partial<Knobs>;
		wounded?: Partial<Knobs>;
	};
	let blow = BLOW_SKILLS[skill];
	let changes = blow === undefined ? { ...always, ...surrounded, ...wounded } : { power: blow };
	return Object.entries(changes)
		.map(([knob, value]) => {
			if (ADDED.has(knob)) return `+${written(value, language)}`;
			let share = (value - 1) * 100;
			return `${share < 0 ? "−" : "+"}${written(Math.abs(share), language)}%`;
		})
		.join(", ");
}

/** Every normal skill, with what earns it. */
function skillsTable(writing: Writing): string {
	let { columns, deeds } = writing.words.wiki;
	let { names } = writing.words.game.growth;
	return markdownTable(
		[columns.skill, columns.does, columns.amount, columns.earnedBy],
		SKILL_IDS.map((id) => [
			names[id].name,
			names[id].effect,
			changeOf(id, writing),
			deeds[SKILLS[id].deed],
		]),
	);
}

/** What a god asks for on the levels after the first one, with how many times each. */
function featsTable(god: GodId, { words }: Writing): string {
	let { columns } = words.wiki;
	let { needs } = words.game.growth.feats;
	return markdownTable(
		[columns.feat, columns.times],
		featsOf(god)
			.slice(1)
			.map((feat) => [needs[feat], `${amountOf(god, feat)}`]),
	);
}

/** The skills with a secret condition, which a text keeps behind a spoiler. */
function secretsTable({ words }: Writing): string {
	let { columns, secrets } = words.wiki;
	let { names } = words.game.growth;
	return markdownTable(
		[columns.skill, columns.does, columns.earnedBy],
		UNIQUE_SKILLS.map((id) => [names[id].name, names[id].effect, secrets[id]]),
	);
}

/** Every spell beside the others, at its first level. */
function spellsTable({ language, words }: Writing): string {
	let { columns } = words.wiki;
	let { elements, ranks } = words.game.magic;
	return markdownTable(
		[columns.spell, columns.element, columns.rank, columns.mana, columns.wait, columns.power],
		SPELLS.map((id) => {
			let { element, rank } = SPELLBOOK[id];
			let { cooldown, mana, power } = statsAt(id, 1);
			return [
				`[[${spellTitleOf(words, id)}]]`,
				elements[element],
				ranks[rank],
				...[mana, cooldown, power].map((number) => written(number, language)),
			];
		}),
	);
}

/** The attributes, with what each does and what teaches it. */
function attributesTable({ words }: Writing): string {
	let { attributes, columns } = words.wiki;
	return markdownTable(
		[columns.attribute, columns.gives, columns.growsWith],
		ATTRIBUTES.map((id) => [
			words.game.attributes[id],
			attributes[id].gives,
			attributes[id].growsWith,
		]),
	);
}

/** The blessings the statue at home can offer. */
function blessingsTable({ words }: Writing): string {
	let { blessings, columns } = words.wiki;
	return markdownTable(
		[columns.blessing, columns.does],
		BLESSINGS.map((id) => [words.game.economy.blessings[id], blessings[id]]),
	);
}

/** From how far each thing the character does is heard. */
function noiseTable({ language, words }: Writing): string {
	let { columns, fists, noise } = words.wiki;
	let { heavy, ...actions } = NOISE;
	let moving = Object.entries(actions).map(([action, reach]) => [
		noise[action as keyof typeof noise],
		written(reach, language),
		action in heavy ? written(reach + heavy[action as keyof typeof heavy], language) : "—",
	]);
	let hits = Object.entries(HITS).map(([weapon, reach]) => {
		let name = weapon === "fists" ? fists : words.game.items.kinds[weapon as "bow"];
		return [`${noise.hit}: ${name.toLowerCase()}`, written(reach, language), "—"];
	});
	return markdownTable([columns.action, columns.heardFrom, columns.inHeavy], [...moving, ...hits]);
}

/** Every enemy by its stratum and then those without one, but for the one whose name is a spoiler. */
function listed(): { species: FoeSpecies; stratum: StratumId | null }[] {
	let known = SPECIES.map((species) => ({ species, stratum: stratumOf(species) }));
	let settled = known.filter(({ species }) => !isHomeless(species));
	let byStratum = STRATA.flatMap((stratum) => settled.filter((one) => one.stratum === stratum));
	return [...byStratum, ...known.filter(({ species }) => isHomeless(species))];
}

/** Who eats whom, by who hunts, with the floors where that hunter lives. */
function huntsTable({ words }: Writing): string {
	let { columns, rows } = words.wiki;
	let hunters = listed().filter(({ species }) => foodOf(species).length > 0);
	return markdownTable(
		[columns.enemy, columns.eats, rows.stratum],
		hunters.map(({ species, stratum }) => {
			let home = homeOf(species);
			let place = `[[${words.game.story.strata[stratum ?? "abyss"].name}]]`;
			return [
				linkTo(words, species),
				foodOf(species)
					.map((one) => linkTo(words, one))
					.join(", "),
				home === null ? place : styleLink(words, home),
			];
		}),
	);
}

/** What every enemy is weak to, resists and is immune to, as its own page says. */
function weaknessesTable({ words }: Writing): string {
	let { columns, rows } = words.wiki;
	return markdownTable(
		[columns.enemy, rows.weak, rows.resists, rows.immune],
		listed().map(({ species }) => {
			let { immune, resists, weak } = natureOf(species, words);
			return [linkTo(words, species), capitalized(weak), resists, immune === "" ? "—" : immune];
		}),
	);
}

/** The type of damage a spell ends up doing: an ally strikes with its own, whatever its branch. */
function damageDoneBy(spell: SpellId): DamageType {
	let ally = Object.values(ALLIES).find((one) => one.spell === spell);
	return ally?.damage ?? damageOfSpell(spell);
}

/** Every type of damage, with the weapons or the spells that do it. */
function damageTable({ words }: Writing): string {
	let { columns } = words.wiki;
	let { items, weaknesses } = words.game;
	return markdownTable(
		[columns.damage, columns.madeBy],
		DAMAGE_TYPES.flatMap((type) => {
			let weapons = WEAPON_KINDS.filter((kind) => WEAPON_DAMAGE[kind] === type);
			let spells = SPELLS.filter((spell) => !followsWeapon(spell) && damageDoneBy(spell) === type);
			let links = [
				...weapons.map((kind) => `[[${capitalized(items.kinds[kind])}]]`),
				...spells.map((spell) => `[[${spellTitleOf(words, spell)}]]`),
			];
			return links.length === 0 ? [] : [[capitalized(weaknesses.types[type]), links.join(", ")]];
		}),
	);
}

/** Every enemy beside the others, on the first floor. */
function enemiesTable({ language, words }: Writing): string {
	let { columns, roles } = words.wiki;
	let { strata } = words.game.story;
	return markdownTable(
		[columns.enemy, columns.stratum, columns.role, columns.life, columns.power, columns.stops],
		listed().map(({ species, stratum }) => {
			let foe = createFoe(1, species, { x: 0, y: 0 }, { floor: 1 });
			let numbers = [foe.life, powerOf(foe), foe.armor.protection * toughnessOf(foe)];
			return [
				linkTo(words, species),
				isHomeless(species) ? "—" : strata[stratum!].name,
				roles[STATS[species].role],
				...numbers.map((number, index) =>
					index === 0 && hasBar(species) ? words.wiki.bar : written(number, language),
				),
			];
		}),
	);
}

/** Every table a text can ask for, by its name. */
export const TABLES: Readonly<Record<string, (writing: Writing) => string>> = {
	attributes: attributesTable,
	bags: bagsTable,
	blessings: blessingsTable,
	crystals: crystalsTable,
	damage: damageTable,
	enemies: enemiesTable,
	...Object.fromEntries(
		GODS.map((god) => [`feats-${god}`, (writing: Writing) => featsTable(god, writing)]),
	),
	focuses: focusesTable,
	"branch-objects": branchObjectsList,
	grimoires: grimoiresTable,
	homes: homesTable,
	"king-sets": kingSetsTable,
	"dragon-sets": dragonSetsTable,
	"queen-set": queenSetTable,
	"god-sets": godSetsTable,
	legendary: legendaryTable,
	materials: materialsTable,
	"materials-by-floor": materialsByFloorTable,
	mythic: mythicTable,
	trophies: trophiesTable,
	hunts: huntsTable,
	noise: noiseTable,
	parts: partsTable,
	prices: depthPricesTable,
	properties: propertiesTable,
	rarities: raritiesTable,
	"rarities-by-floor": raritiesByFloorTable,
	repairs: repairsTable,
	secrets: secretsTable,
	skills: skillsTable,
	spells: spellsTable,
	standings: standingsTable,
	weaknesses: weaknessesTable,
	weapons: weaponsTable,
};
