/**
 * What the pages of weapons, spells and gods have besides their text: the name the game gives them, their
 * picture, a box with their numbers and a table of what each does, all read from the engine.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { InfoboxGroup, Page } from "@sdxc/wiki";

import { markdownTable } from "@sdxc/wiki";

import type { SpellId } from "~/app/services/game/magic/spells";
import type { GodId, WeaponKind } from "~/app/services/game/types";
import type { HitEffects } from "~/app/services/game/weapons/effects";
import type { Draw, Fighting } from "~/app/services/game/weapons/moves";

import { AFFINITY, BLADE, FISTS, GRIMOIRES, WEAPONS, WEAR } from "~/app/services/game/balance";
import { plainWeapon } from "~/app/services/game/gear";
import { GOD_BRANCHES } from "~/app/services/game/gifts";
import { GOD_ATTRIBUTES, START_LEVELS } from "~/app/services/game/gods";
import { amountOf, featsOf } from "~/app/services/game/growth/feats";
import { GUILDMATES, WORSHIPS } from "~/app/services/game/guildmates/cast";
import { listPrice, WEAPON_MATERIALS } from "~/app/services/game/items";
import { usesFor } from "~/app/services/game/magic/progress";
import { SPELLBOOK, SPELLS, statsAt } from "~/app/services/game/magic/spells";
import { ATTRIBUTES } from "~/app/services/game/progress";
import { GODS, WEAPON_KINDS } from "~/app/services/game/types";
import { isShooting, MOVES, SHOTS } from "~/app/services/game/weapons/moves";
import { HITS } from "~/app/services/game/weapons/noise";
import { DEPTHS } from "~/app/services/game/world/balance";
import { stratumOf } from "~/app/services/game/world/strata";
import routes from "~/routes/web";

import type { Writing } from "./words";

import { capitalized, linkTo, rounded, spellTitleOf, written } from "./words";

/** What the catalog adds to a page. */
export interface Entry extends Pick<Page, "title" | "icon" | "infobox"> {
	/** Markdown that goes after the text of the page. */
	more?: string;
}

/** Makes an entry in a language. */
type EntryIn = (writing: Writing) => Entry;

/** A box with the picture of a page and its rows. */
function boxOf(
	item: string,
	title: string,
	groups: InfoboxGroup[],
): Pick<Entry, "icon" | "infobox"> {
	let src = routes.itemPicture.href({ item });
	return { icon: src, infobox: { images: [{ src, alt: title, caption: title }], groups } };
}

/** What a hit does besides its power, in words. */
function alsoOf(effects: HitEffects | undefined, { language, words }: Writing): string {
	let { weapon } = words.wiki;
	let { pierce = 0, push = 0, stun = 0 } = effects ?? {};
	let said = [
		...(stun > 0 ? [weapon.stun.replace("{$amount}", written(stun, language))] : []),
		...(pierce > 0 ? [weapon.pierce.replace("{$amount}", written(pierce * 100, language))] : []),
		...(push > 0 ? [weapon.push] : []),
	];
	return said.length === 0 ? "—" : said.join(", ");
}

/** A hit of a table, whatever the weapon. */
interface Hit {
	time: number;
	power: number;
	reach: number;
	cost: number;
	effects?: HitEffects;
}

/** The names of the hits of a chain: all of them share one, except the last. */
interface HitNames {
	each: string;
	last: string;
}

/** The rows of a chain: the hits that are equal share one, with how many there are. */
function rowsOfChain(
	chain: ReadonlyArray<Hit>,
	names: HitNames,
	rowOf: (name: string, hit: Hit) => string[],
): string[][] {
	let [first] = chain;
	let last = chain.at(-1);
	if (first === undefined || last === undefined) return [];
	let before = chain.length - 1;
	let name = before > 1 ? `${names.each} × ${before}` : names.each;
	return [rowOf(name, first), rowOf(names.last, last)];
}

/** The shots of a chain as hits, each let go as soon as it can be or drawn all the way. */
function shotsOf(draws: ReadonlyArray<Draw>, drawn: "least" | "full"): Hit[] {
	return draws.map(({ charged = {}, cost, effects, far, power, range, time }) => ({
		time: time[drawn],
		power: power[drawn],
		reach: drawn === "full" ? (far?.range ?? range) : range,
		cost,
		effects: drawn === "full" ? { ...effects, ...charged } : effects,
	}));
}

/** The seconds a weapon's button is held for its strongest attack; null for a bow, whose arrows grow all the while. */
function holdOf(kind: WeaponKind): number | null {
	if (kind === "bow") return null;
	return isShooting(kind) ? SHOTS[kind].chain[0]!.time.full : MOVES[kind].charged.hold;
}

/** Every hit of a way to fight, as a table: its chain, the heavy one and the charged attack. */
function hitsTable(fighting: Fighting, writing: Writing): string {
	let { language, words } = writing;
	let { columns, weapon } = words.wiki;
	let scale = fighting === "fists" ? FISTS : 1;
	let rowOf = (name: string, { cost, effects, power, reach, time }: Hit) => [
		name,
		...[power * scale, time, reach, cost].map((number) => written(number, language)),
		alsoOf(effects, writing),
	];
	let head = [
		columns.move,
		columns.power,
		columns.time,
		columns.reach,
		columns.stamina,
		columns.also,
	];
	let chain: HitNames = { each: weapon.hit, last: weapon.last };
	let heavy: HitNames = { each: weapon.heavy, last: weapon.heavyLast };
	if (fighting === "bow") {
		let { chain: arrows, heavy: heavier } = SHOTS.bow;
		let names = { each: weapon.heavyArrow, last: weapon.heavyLastArrow };
		return markdownTable(head, [
			...rowsOfChain(
				shotsOf(arrows, "full"),
				{ each: weapon.arrow, last: weapon.lastArrow },
				rowOf,
			),
			...rowsOfChain(shotsOf(heavier, "full"), names, rowOf),
		]);
	}
	if (isShooting(fighting)) {
		let { chain: shots } = SHOTS[fighting];
		let names: Record<typeof fighting, [HitNames, HitNames]> = {
			sling: [
				{ each: weapon.stone, last: weapon.lastStone },
				{ each: weapon.heavyStone, last: weapon.lastHeavyStone },
			],
			chakram: [
				{ each: weapon.throw, last: weapon.lastThrow },
				{ each: weapon.farThrow, last: weapon.lastFarThrow },
			],
		};
		let [quick, full] = names[fighting];
		return markdownTable(head, [
			...rowsOfChain(shotsOf(shots, "least"), quick, rowOf),
			...rowsOfChain(shotsOf(shots, "full"), full, rowOf),
		]);
	}
	let moves = MOVES[fighting];
	return markdownTable(head, [
		...rowsOfChain(moves.chain, chain, rowOf),
		...rowsOfChain(moves.heavy ?? [], heavy, rowOf),
		rowOf(weapon.charged, moves.charged),
	]);
}

/** The page of a weapon. */
function weaponEntry(kind: WeaponKind, writing: Writing): Entry {
	let { words } = writing;
	let { weapon } = words.wiki;
	let title = capitalized(words.game.items.kinds[kind]);
	let { attributes, hands, wear } = WEAPONS[kind];
	let [material = "iron"] = WEAPON_MATERIALS[kind];
	let named = (label: string) =>
		label.replace("{$material}", words.game.items.stuffs[material].toLowerCase());
	let trained = ATTRIBUTES.filter((name) => (attributes[name] ?? 0) > 0);
	let hold = holdOf(kind);
	let charge = hold === null ? [] : [{ id: "hold", label: weapon.hold, value: rounded(hold) }];
	return {
		title,
		...boxOf(kind, title, [
			{
				rows: [
					{ id: "hands", label: weapon.hands, value: hands },
					{
						id: "attributes",
						label: weapon.attributes,
						value: trained.map((name) => words.game.attributes[name]).join(", "),
					},
					...charge,
					{ id: "noise", label: weapon.noise, value: HITS[kind] },
					{
						id: "wear",
						label: named(weapon.wear),
						value: Math.round(1 / (WEAR.sword * wear * BLADE[material].wear)),
					},
					{
						id: "price",
						label: named(weapon.price),
						value: listPrice(plainWeapon(kind, material, kind)),
					},
				],
			},
		]),
		more: `## ${weapon.moves}\n\n${hitsTable(kind, writing)}`,
	};
}

/** The page of bare hands, which the engine fights with when both are empty. */
function fistsEntry(writing: Writing): Entry {
	let { fists, weapon } = writing.words.wiki;
	let rows = [
		{ id: "hands", label: weapon.hands, value: 2 },
		{ id: "hold", label: weapon.hold, value: rounded(MOVES.fists.charged.hold) },
		{ id: "noise", label: weapon.noise, value: HITS.fists },
	];
	return {
		title: fists,
		...boxOf("fists", fists, [{ rows }]),
		more: `## ${weapon.moves}\n\n${hitsTable("fists", writing)}`,
	};
}

/** The page of a spell, with what each of its levels gives. */
function spellEntry(id: SpellId, { language, words }: Writing): Entry {
	let { columns, spell } = words.wiki;
	let { elements, ranks, spells } = words.game.magic;
	let { element, improvements, rank } = SPELLBOOK[id];
	let { chant, range } = SPELLBOOK[id].numbers;
	let effects = spells[id].effects as Readonly<Partial<Record<string, string>>>;
	let title = spellTitleOf(words, id);
	let levels = [{ level: 1, gains: spell.start }].concat(
		improvements.map(({ effect, level }) => ({ level, gains: effects[effect] ?? effect })),
	);
	let table = markdownTable(
		[columns.level, columns.gains, columns.power, columns.mana, columns.wait, columns.practice],
		levels.map(({ gains, level }) => {
			let { cooldown, mana, power } = statsAt(id, level);
			let numbers = [power, mana, cooldown, usesFor(id, level)];
			return [`${level}`, gains, ...numbers.map((number) => written(number, language))];
		}),
	);
	return {
		title,
		...boxOf(id, title, [
			{
				rows: [
					{ id: "element", label: spell.element, value: elements[element] },
					{ id: "rank", label: spell.rank, value: ranks[rank] },
					...(range > 0 ? [{ id: "range", label: spell.range, value: range }] : []),
					...(chant > 0 ? [{ id: "chant", label: spell.chant, value: chant }] : []),
					{ id: "grimoire", label: spell.grimoire, value: GRIMOIRES.prices[rank] },
				],
			},
			{
				title: `${spell.atLevel} 1`,
				rows: (["power", "mana", "cooldown"] as const).map((name) => ({
					id: name,
					label: spell[name],
					value: rounded(statsAt(id, 1)[name]),
				})),
			},
		]),
		more: `## ${spell.levels}\n\n${table}`,
	};
}

/** The page of a god. */
function godEntry(id: GodId, { language, words }: Writing): Entry {
	let { god } = words.wiki;
	let title = words.game.gods[id].name;
	let worshipper = GUILDMATES.find((adventurer) => WORSHIPS[adventurer] === id);
	let faithful =
		worshipper === undefined
			? []
			: [{ id: "worshipper", label: god.worshipper, value: words.game.people[worshipper].name }];
	let attribute = words.game.attributes[GOD_ATTRIBUTES[id]];
	return {
		title,
		...boxOf(id, title, [
			{
				rows: [
					{ id: "start", label: god.start, value: words.game.fighting.levels[START_LEVELS[id]] },
					{ id: "branch", label: god.branch, value: words.game.magic.elements[GOD_BRANCHES[id]] },
					{ id: "attribute", label: god.attribute, value: attribute },
					{ id: "more", label: god.more, value: `+${written((AFFINITY - 1) * 100, language)}%` },
					{
						id: "feat",
						label: god.feat,
						value: god.feats[id].replace("{$count}", `${amountOf(id, featsOf(id)[0]!)}`),
					},
					...faithful,
				],
			},
		]),
	};
}

/** The page of what is below the last stratum, whose name the game keeps with those of the strata. */
function abyssEntry({ words }: Writing): Entry {
	let { abyss } = words.wiki;
	return {
		title: words.game.story.strata.abyss.name,
		icon: routes.itemPicture.href({ item: "passage" }),
		infobox: {
			groups: [
				{
					rows: [
						{ id: "from", label: abyss.from, value: DEPTHS.last + 1 },
						{ id: "rules", label: abyss.rules, value: stratumOf(1, DEPTHS.last + 1).rules.length },
						{ id: "change", label: abyss.change, value: DEPTHS.stratum },
						{ id: "dress", label: abyss.dress, value: DEPTHS.style },
						{ id: "guard", label: abyss.guard, value: linkTo(words, "forerunner"), spoiler: true },
					],
				},
			],
		},
	};
}

/** Every page the catalogs of the engine ask for, by its address. Each one needs its text. */
export const CATALOG: ReadonlyMap<string, EntryIn> = new Map<string, EntryIn>([
	...WEAPON_KINDS.map(
		(id) => [`weapons/${id}`, (writing: Writing) => weaponEntry(id, writing)] as const,
	),
	["weapons/fists", fistsEntry],
	...SPELLS.map((id) => [`magic/${id}`, (writing: Writing) => spellEntry(id, writing)] as const),
	...GODS.map((id) => [`gods/${id}`, (writing: Writing) => godEntry(id, writing)] as const),
	["places/abyss", abyssEntry],
]);
