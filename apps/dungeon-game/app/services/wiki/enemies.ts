/**
 * The wiki's page of every enemy, with the numbers the engine plays with: a change of balance reaches the
 * wiki on the next deploy. The text of each page is written apart and joined here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Infobox, InfoboxGroup, InfoboxImage, InfoboxRow, Page } from "@sdxc/wiki";

import type { DamageType } from "~/app/services/game/damage";
import type { Move } from "~/app/services/game/foes/moves";
import type { Phase } from "~/app/services/game/foes/species";
import type { SetId } from "~/app/services/game/sets/kinds";
import type { Foe, FoeSpecies } from "~/app/services/game/types";
import type { Shown, Verdict } from "~/app/services/game/weaknesses";
import type { StratumId } from "~/app/services/game/world/types";
import type { Language } from "~/app/services/play/language";

import { WEAKNESS } from "~/app/services/game/balance";
import { kindredWith } from "~/app/services/game/bestiary/families";
import { phasesOf, styleOf } from "~/app/services/game/foes/adventurer";
import { BOSS_OF, hasBar, isBoss } from "~/app/services/game/foes/bosses";
import { createFoe } from "~/app/services/game/foes/create";
import { isHomeless, isLone } from "~/app/services/game/foes/guardian";
import { isOfAbyss } from "~/app/services/game/foes/guards";
import { bossPartyOf, speciesOn } from "~/app/services/game/foes/parties";
import { SPECIES as STATS } from "~/app/services/game/foes/species";
import { powerOf, toughnessOf } from "~/app/services/game/foes/state";
import { isKing } from "~/app/services/game/kings/kinds";
import { kingOf } from "~/app/services/game/kings/kings";
import { spoilsOf } from "~/app/services/game/loot";
import { SANCTUARIES } from "~/app/services/game/lords/balance";
import { isLord } from "~/app/services/game/lords/kinds";
import { lordOf } from "~/app/services/game/lords/lords";
import { isSetId, piecesOf } from "~/app/services/game/sets/kinds";
import { newProgress } from "~/app/services/game/start";
import { isHead } from "~/app/services/game/tiamat/kinds";
import { GODS, SPECIES } from "~/app/services/game/types";
import { NATURES, shownOn, tierOf } from "~/app/services/game/weaknesses";
import { DEPTHS } from "~/app/services/game/world/balance";
import { hasBoss, stratumAt } from "~/app/services/game/world/strata";
import { LANGUAGES } from "~/app/services/play/language";
import routes from "~/routes/web";

import type { Words } from "./words";

import { nameOf, rowsOfAttack } from "./attacks";
import { ENEMIES, KINDRED_CATEGORIES, ROLE_CATEGORIES, stratumCategory } from "./families";
import { ABYSS_COLOR, PLACE_COLORS } from "./place-colors";
import { posturesOf } from "./portraits";
import { homeOf, styleLink } from "./styles";
import { linkTo, pluralOf, rounded, titleOf, WORDS } from "./words";

/** The floors of a stratum, counted from its first. */
const FLOORS = Array.from({ length: DEPTHS.stratum }, (_, index) => index + 1);

/** The floor of a stratum where its boss waits. */
export const BOSS_FLOOR = FLOORS.find(hasBoss)!;

/** The floors the page tells the strength of: where a boss can wait in the first, third and last strata. */
const DEEPER = [0, 2, 4].map((strata) => BOSS_FLOOR + strata * DEPTHS.stratum);

/** The color of the wanderers and the guardian, who have no stratum to take it from. */
const LONE_COLOR = "#e0a848";

/** Gives the written text of an enemy's page, in Markdown. */
export type TextOf = (species: FoeSpecies, language: Language) => string;

/** The address of an enemy's page, the same in every language. */
export function slugOf(species: FoeSpecies): string {
	return `enemies/${species}`;
}

/** The floor the numbers of an enemy are told for: the first, or the first it waits on for those who are only deeper. */
export function floorOf(species: FoeSpecies): number {
	if (species === BOSS_OF.abyss || isHead(species)) return DEPTHS.last + BOSS_FLOOR;
	if (isOfAbyss(species)) return DEPTHS.last + DEPTHS.stratum + BOSS_FLOOR;
	return stratumOf(species) === null ? DEPTHS.last : 1;
}

/** An enemy as it is met on a floor. */
function meet(species: FoeSpecies, options: { floor?: number; strong?: boolean } = {}): Foe {
	return createFoe(1, species, { x: 0, y: 0 }, { floor: floorOf(species), ...options });
}

/**
 * The power a hit needs to get through an enemy's armor. Below the first stratum the engine divides every
 * hit instead of raising the armor, which asks for the same power.
 */
function protectionOf(foe: Foe): number {
	return foe.armor.protection * toughnessOf(foe);
}

/** The rows that say at a glance what an enemy is like, which a theme may show large. */
const HIGHLIGHTS = new Set<string>(["role", "life", "protection", "power", "speed", "sight"]);

/** A row whose label is one of the wiki's. */
function row(words: Words, id: keyof Words["wiki"]["rows"], value: string | number): InfoboxRow {
	return {
		id,
		label: words.wiki.rows[id],
		value: typeof value === "number" ? rounded(value) : value,
		...(HIGHLIGHTS.has(id) ? { highlight: true } : {}),
	};
}

/** The stratum an enemy lives in; null for the one who waits at the end of them all. */
export function stratumOf(species: FoeSpecies): StratumId | null {
	let { stratum } = STATS[species];
	if (isKing(species) || isLord(species)) return stratum;
	return isBoss(species) && BOSS_OF[stratum] !== species ? null : stratum;
}

/** The first floor of its stratum an enemy waits on. */
function firstFloorOf(species: FoeSpecies, stratum: StratumId): number {
	if (isBoss(species)) return BOSS_FLOOR;
	return FLOORS.find((floor) => speciesOn(stratumAt(stratum, 0, floor), floor).includes(species))!;
}

/** Who waits with a boss. The company of the others is on the page of their stratum. */
function companyOf(species: FoeSpecies, stratum: StratumId): FoeSpecies[] {
	let lord = lordOf(species);
	if (lord !== null) return [lord.servant];
	let king = kingOf(species);
	if (king !== null) return [...new Set(king.court)];
	if (!isBoss(species)) return [];
	return [...new Set(bossPartyOf(stratum).filter((other) => other !== species))];
}

/** The part of its body an enemy can leave, which a rare one always does; null for one that leaves none. */
function partOf(species: FoeSpecies, { game }: Words): string | null {
	let rare = createFoe(1, species, { x: 0, y: 0 }, { rare: true });
	let part = spoilsOf(1, newProgress(), rare, { level: 1 }).find((item) => item.type === "part");
	return part === undefined ? null : game.items.parts[part.part];
}

/** The pieces of its set an enemy leaves, one at a time. */
function piecesLeft(set: SetId, { game }: Words): string {
	return piecesOf(set)
		.map((piece) => `[[${game.sets.title}|${game.items.uniques[piece]}]]`)
		.join(", ");
}

/** What an enemy is and where it waits. */
function identityOf(species: FoeSpecies, words: Words): InfoboxGroup {
	let stratum = stratumOf(species);
	let rows = [row(words, "role", words.wiki.roles[STATS[species].role])];
	if (stratum !== null && !isHomeless(species)) {
		rows.push(row(words, "stratum", `[[${words.game.story.strata[stratum].name}]]`));
		if (!isKing(species) && !isLord(species))
			rows.push(row(words, "floor", firstFloorOf(species, stratum)));
		let company = companyOf(species, stratum);
		if (company.length > 0) {
			rows.push(row(words, "company", company.map((other) => linkTo(words, other)).join(", ")));
		}
	}
	let home = isLord(species) ? SANCTUARIES[species].style : homeOf(species);
	if (home !== null) rows.push(row(words, "home", styleLink(words, home)));
	if (isSetId(species)) rows.push(row(words, "set", piecesLeft(species, words)));
	let part = partOf(species, words);
	return { rows: part === null ? rows : [...rows, row(words, "part", part)] };
}

/** What it takes to bring an enemy down. */
function resistanceOf(species: FoeSpecies, words: Words): InfoboxGroup {
	let foe = meet(species);
	let { turn } = STATS[species];
	let life = row(words, "life", foe.life);
	let rows = [
		hasBar(species) ? { ...life, label: words.wiki.rows.bar } : life,
		row(words, "protection", protectionOf(foe)),
		row(words, "power", powerOf(foe)),
	];
	let hasShield = foe.shield !== null;
	if (hasShield) rows.push(row(words, "shield", toughnessOf(foe) / foe.shieldWear));
	if (hasShield && turn !== undefined) rows.push(row(words, "turnShielded", turn.shielded));
	if (turn !== undefined) rows.push(row(words, "turn", turn.bare));
	return { title: `${words.wiki.groups.resistance} ${floorOf(species)}`, rows };
}

/** The types of damage of a part of what an enemy is, each after the first one with the floor it shows on. */
function revealedOf(
	species: FoeSpecies,
	words: Words,
	pick: (shown: Shown) => ReadonlyArray<DamageType>,
): string {
	let known = new Map<DamageType, number>();
	for (let floor of [1, ...WEAKNESS.reveals]) {
		for (let type of pick(shownOn(species, tierOf({ species }), floor))) {
			if (!known.has(type)) known.set(type, floor);
		}
	}
	let { types } = words.game.weaknesses;
	return [...known]
		.map(([type, floor]) =>
			floor === 1 ? types[type] : `${types[type]} (${words.wiki.since} ${floor})`,
		)
		.join(", ");
}

/** What an enemy is weak to, resists and is immune to, in words. What it has none of is empty. */
export function natureOf(species: FoeSpecies, words: Words): Record<Verdict, string> {
	return {
		weak: words.game.weaknesses.types[NATURES[species].weak],
		resists: revealedOf(species, words, ({ resists }) => resists),
		immune: revealedOf(species, words, ({ immune }) => (immune === null ? [] : [immune])),
	};
}

/** How each type of damage does against an enemy. */
function damageOf(species: FoeSpecies, words: Words): InfoboxGroup {
	let nature = natureOf(species, words);
	let ids = ["weak", "resists", "immune"] as const;
	return {
		title: words.wiki.groups.damage,
		rows: ids.filter((id) => nature[id] !== "").map((id) => row(words, id, nature[id])),
	};
}

/** How an enemy moves and from how far it sees. */
function movementOf(species: FoeSpecies, words: Words): InfoboxGroup {
	let { keeps, manner, sight, speed } = STATS[species];
	let rows = [
		row(words, "manner", words.wiki.manners[manner]),
		row(words, "speed", speed),
		row(words, "sight", sight),
	];
	if (keeps !== undefined && manner === "distance") {
		rows.push(row(words, "near", keeps.near), row(words, "far", keeps.far));
	}
	return { title: words.wiki.groups.movement, rows };
}

/** The numbers of the strong version, which no boss, no wanderer and no guardian has. */
function strengthOf(species: FoeSpecies, words: Words): InfoboxGroup[] {
	if (isBoss(species) || isLone(species)) return [];
	let foe = meet(species, { strong: true });
	let { life, power, protection } = words.wiki.rows;
	return [
		{
			title: words.wiki.groups.strong,
			collapsed: true,
			rows: [
				{ id: "strong-life", label: life, value: rounded(foe.life) },
				{ id: "strong-protection", label: protection, value: rounded(protectionOf(foe)) },
				{ id: "strong-power", label: power, value: rounded(powerOf(foe)) },
			],
		},
	];
}

/** How hard an enemy hits and resists further down, where any stratum can be. */
function depthOf(species: FoeSpecies, words: Words): InfoboxGroup[] {
	if (stratumOf(species) === null) return [];
	let { powerAt, protectionAt } = words.wiki.rows;
	let rows = DEEPER.flatMap((floor) => {
		let foe = meet(species, { floor });
		return [
			{ id: `power-${floor}`, label: `${powerAt} ${floor}`, value: rounded(powerOf(foe)) },
			{
				id: `protection-${floor}`,
				label: `${protectionAt} ${floor}`,
				value: rounded(protectionOf(foe)),
			},
		];
	});
	return [{ title: words.wiki.groups.depth, collapsed: true, rows }];
}

/** The rows of an attack inside a group that has others, each named after its attack. */
function rowsInGroup(foe: Foe, move: Move, words: Words, id: string): InfoboxRow[] {
	return rowsOfAttack(foe, move, words, { id, label: `${nameOf(move, words)}: ` });
}

/** What the title of each later phase says of a boss, and of the heads of Tiamat, which have a bar for each. */
const TURNS = ["half", "fury"] as const;
const TIAMAT_BARS = ["chest", "whole"] as const;

/**
 * The way of fighting a boss changes to at half of its life, the first time or once it is back, in one group so that nothing outside of it says which attacks come. Its ids
 * carry the phase, since an attack can return with other numbers.
 */
function phaseOf(foe: Foe, phase: Phase, index: number, words: Words): InfoboxGroup {
	let id = `phase-${index + 1}`;
	return {
		title: words.wiki.groups[(isHead(foe.species) ? TIAMAT_BARS : TURNS)[index - 1]!],
		collapsed: true,
		spoiler: true,
		rows: [
			{ id: `${id}-speed`, label: words.wiki.rows.speed, value: phase.speed },
			{
				id: `${id}-manner`,
				label: words.wiki.rows.manner,
				value: words.wiki.manners[phase.manner],
			},
			...phase.moves.flatMap((move) => rowsInGroup(foe, move, words, `${id}-`)),
		],
	};
}

/**
 * What the one who waits at the end fights with, a group for each god the character can have. The last
 * phase of a style has every attack of the earlier ones.
 */
function stylesOf(species: FoeSpecies, words: Words): InfoboxGroup[] {
	let foe = meet(species);
	return GODS.map((god) => {
		let { elements, shield, weapon } = styleOf(god);
		let carries = [
			...(weapon === "fists" ? [] : [words.game.items.kinds[weapon]]),
			...elements.map((element) => words.game.magic.elements[element]),
			...(shield ? [words.game.items.kinds.shield] : []),
		];
		return {
			title: words.game.gods[god].name,
			collapsed: true,
			spoiler: true,
			rows: [
				{
					id: `${god}-style`,
					label: words.wiki.rows.style,
					value: carries.join(", ").toLowerCase(),
				},
				...phasesOf(god)
					.at(-1)!
					.moves.flatMap((move) => rowsInGroup(foe, move, words, `${god}-`)),
			],
		};
	});
}

/** The attacks an enemy begins its fight with, each in a group, and then the phases that follow. */
function attacksOf(species: FoeSpecies, words: Words): InfoboxGroup[] {
	if (species === "forerunner") return stylesOf(species, words);
	let foe = meet(species);
	let { moves, phases = [] } = STATS[species];
	return [
		...moves.map((move) => ({
			title: nameOf(move, words),
			collapsed: true,
			rows: rowsOfAttack(foe, move, words),
		})),
		...phases.slice(1).map((phase, index) => phaseOf(foe, phase, index + 1, words)),
	];
}

/** The pictures of an enemy, as it waits and as it shows an attack. */
function imagesOf(species: FoeSpecies, words: Words): InfoboxImage[] {
	return posturesOf(species).map((posture) => ({
		src: routes.enemyPicture.href({ species, posture }),
		alt: `${titleOf(words, species)}: ${words.wiki.pictures[posture].toLowerCase()}`,
		caption: words.wiki.pictures[posture],
	}));
}

/** The box of facts of an enemy. */
export function infoboxOf(species: FoeSpecies, language: Language): Infobox {
	let words = WORDS[language];
	return {
		images: imagesOf(species, words),
		groups: [
			identityOf(species, words),
			resistanceOf(species, words),
			damageOf(species, words),
			movementOf(species, words),
			...attacksOf(species, words),
			...strengthOf(species, words),
			...depthOf(species, words),
		],
	};
}

/**
 * What an enemy is listed under, as in the bestiary, with its color: its family, its stratum, or its role for
 * one with neither. The color stays the one of where it lives.
 */
function groupOf(species: FoeSpecies): { color: string; group: string } | null {
	let kindred = kindredWith(species);
	let stratum = stratumOf(species);
	if (kindred !== null) {
		let place = stratum === null ? ABYSS_COLOR : PLACE_COLORS[stratum];
		let color = isHomeless(species) ? LONE_COLOR : place;
		return { color, group: KINDRED_CATEGORIES[kindred] };
	}
	if (isHomeless(species))
		return { color: LONE_COLOR, group: ROLE_CATEGORIES[STATS[species].role] };
	return stratum === null
		? null
		: { color: PLACE_COLORS[stratum], group: stratumCategory(stratum) };
}

/** The categories of an enemy: all of them, the one it is listed under, and its role's. */
function categoriesOf(species: FoeSpecies): string[] {
	let home = groupOf(species)?.group;
	let role = ROLE_CATEGORIES[STATS[species].role];
	return [ENEMIES, ...(home === undefined || home === role ? [] : [home]), role];
}

/**
 * Joins what the game knows of an enemy with the text written about it. The one who waits at the end of the
 * story is a spoiler by name, which keeps them out of the lists.
 */
export function enemyPage(species: FoeSpecies, language: Language, text: string): Page {
	let words = WORDS[language];
	let title = titleOf(words, species);
	let plural = pluralOf(words, species);
	return {
		slug: slugOf(species),
		language,
		title,
		body: text,
		categories: categoriesOf(species),
		aliases: plural === title ? [] : [plural],
		...(isBoss(species) ? { template: "boss" } : {}),
		icon: routes.enemyPicture.href({ species, posture: "rest" }),
		...groupOf(species),
		spoiler: stratumOf(species) === null,
		infobox: infoboxOf(species, language),
	};
}

/** The page of every enemy in every language of the game. */
export function enemyPages(textOf: TextOf): Page[] {
	return LANGUAGES.flatMap((language) =>
		SPECIES.map((species) => enemyPage(species, language, textOf(species, language))),
	);
}
