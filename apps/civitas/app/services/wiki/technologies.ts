/**
 * The page of each technology: the years new buildings may use it, and what it changes in them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { InfoboxRow } from "@sdxc/wiki";

import type { Technology, TechnologyEffect } from "~/app/services/simulation/technology";

import { BUILDING_TYPES } from "~/app/services/simulation/catalog";
import { BUENOS_AIRES_ERA_TABLE, ERAS, TECHNOLOGIES } from "~/app/services/simulation/technology";

import type { EntryOf } from "./entry";
import type { Writing } from "./words";

import { buildingLink } from "./buildings";
import { nameIn } from "./words";

/** The year an era that does something to a technology begins, or nothing when none does. */
function yearOf(id: string, what: "introduces" | "retires"): number | undefined {
	return BUENOS_AIRES_ERA_TABLE.find(({ era }) => ERAS[era]?.[what].includes(id))?.from;
}

/** What an effect changes, and by how much. */
function effectRow(effect: TechnologyEffect, writing: Writing): InfoboxRow {
	let { locale, wiki } = writing;
	let { factor, field, target } = effect;
	let name = target.type
		? buildingLink(target.type, writing)
		: wiki.categories[`building-${target.category ?? "residential"}`].title;
	let change = locale.percent(Math.abs(factor - 1));
	return {
		id: `${field}-${target.type ?? target.category}`,
		label: nameIn({ ...wiki.capabilities, constructionCost: wiki.rows.cost }, field),
		value: `${factor < 1 ? "−" : "+"}${change} (${name})`,
	};
}

/** The entry of a technology. */
function technologyEntry(technology: Technology): EntryOf {
	return (writing) => {
		let { locale, wiki } = writing;
		let { groups, rows } = wiki.technology;
		let from = yearOf(technology.id, "introduces");
		let until = yearOf(technology.id, "retires");
		let needed = Object.values(BUILDING_TYPES).filter(({ requires }) =>
			requires?.includes(technology.id),
		);
		let facts: InfoboxRow[] = [
			...(from === undefined ? [] : [{ id: "from", label: rows.from, value: String(from) }]),
			...(until === undefined ? [] : [{ id: "until", label: rows.until, value: String(until) }]),
			{
				id: "renovation",
				label: rows.renovation,
				value: locale.percent(technology.renovationShare),
			},
			...(needed.length === 0
				? []
				: [
						{
							id: "needed",
							label: rows.needed,
							value: needed.map(({ id }) => buildingLink(id, writing)).join(", "),
						},
					]),
		];
		let effects = technology.effects.map((effect) => effectRow(effect, writing));
		return {
			title: nameIn(wiki.technologies, technology.id),
			infobox: {
				groups: [
					{ rows: facts },
					...(effects.length === 0 ? [] : [{ title: groups.effects, rows: effects }]),
				],
			},
		};
	};
}

/** The page of every technology, by its address. */
export const TECHNOLOGY_ENTRIES: ReadonlyArray<readonly [string, EntryOf]> = Object.values(
	TECHNOLOGIES,
).map((technology) => [`technology/${technology.id}`, technologyEntry(technology)]);
