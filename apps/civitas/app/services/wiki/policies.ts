/**
 * The page of each subject a government decides on, with who decides it, and the table of what it may choose:
 * each option and the numbers it takes, from the engine's list of policies.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { markdownTable } from "@sdxc/wiki";

import type { ParameterDefinition, PolicyDefinition } from "~/app/services/simulation/policies";

import { POLICIES } from "~/app/services/simulation/policies";

import type { EntryOf } from "./entry";
import type { Writing } from "./words";

import { capitalized, grouped, nameIn } from "./words";

/** The options a government may still choose of each subject, by its key. */
const SUBJECTS = grouped(
	Object.values(POLICIES).filter(({ retired }) => !retired),
	({ key }) => key,
);

/** The part of a policy's id that names the option. */
function optionOf({ id }: PolicyDefinition): string {
	return id.slice(id.indexOf("/") + 1);
}

/**
 * A number with its unit, whose text starts with the sign that goes against the number: `%`, `×` or `$`.
 */
function measured(value: number, unit: string, { game, locale }: Writing): string {
	let text = nameIn(game.policies.units, unit);
	let format = new Intl.NumberFormat(locale.tag, { maximumFractionDigits: 3 });
	if (text.startsWith("%")) return `${format.format(value * 100)}${text}`;
	if (text.startsWith("×")) return `${format.format(value)}${text}`;
	if (text.startsWith("$")) return `$${format.format(value)}${text.slice(1)}`;
	return `${format.format(value)} ${text}`;
}

/** A number an option takes: what it is, where it starts and how far it goes. */
function parameterText(id: string, definition: ParameterDefinition, writing: Writing): string {
	let { game, wiki } = writing;
	let { default: start, max, min, unit } = definition;
	let scale = nameIn(game.policies.units, unit).startsWith("%") ? 100 : 1;
	let range = wiki.policies.range
		.replace("{$min}", plain(min * scale, writing))
		.replace("{$max}", plain(max * scale, writing));
	return `${nameIn(game.policies.parameters, id)}: ${measured(start, unit, writing)} (${range})`;
}

/** A number on its own, with the decimals a range needs. */
function plain(value: number, { locale }: Writing): string {
	return new Intl.NumberFormat(locale.tag, { maximumFractionDigits: 3 }).format(value);
}

/** The options of a subject: what each does, and the numbers it takes. */
function optionsTable(options: readonly PolicyDefinition[], writing: Writing): string {
	let { game, wiki } = writing;
	let texts = game.policies.catalog as Record<
		string,
		Record<string, { name: string; description: string }>
	>;
	let { columns } = wiki.policies;
	return markdownTable(
		[columns.option, columns.does, columns.numbers],
		options.map((policy) => {
			let text = texts[policy.key]?.[optionOf(policy)];
			let numbers = Object.entries(policy.parameters ?? {}).map(([id, definition]) =>
				parameterText(id, definition, writing),
			);
			return [`**${text?.name ?? policy.id}**`, text?.description ?? "", numbers.join("; ")];
		}),
	);
}

/** The table of each subject, as a text asks for it: `{{table policies.fuel-pricing}}`. */
export const POLICY_TABLES: Readonly<Record<string, (writing: Writing) => string>> =
	Object.fromEntries(
		Array.from(SUBJECTS, ([key, options]) => [
			`policies.${key}`,
			(writing) => optionsTable(options, writing),
		]),
	);

/** The page of every subject, by its address. */
export const POLICY_ENTRIES: ReadonlyArray<readonly [string, EntryOf]> = Array.from(
	SUBJECTS,
	([key, options]) => [
		`policies/${key}`,
		({ game, wiki }) => {
			let { enactments, rows } = wiki.policies;
			let powers = [...new Set(options.map(({ power }) => nameIn(game.engine.powers, power)))];
			let ways = [...new Set(options.map(({ enactment }) => enactments[enactment]))];
			return {
				title: nameIn(game.policies.mechanisms, key),
				infobox: {
					groups: [
						{
							rows: [
								{ id: "power", label: rows.power, value: capitalized(powers.join(", ")) },
								{ id: "enactment", label: rows.enactment, value: ways.join(", ") },
								{ id: "options", label: rows.options, value: options.length },
							],
						},
					],
				},
			};
		},
	],
);
