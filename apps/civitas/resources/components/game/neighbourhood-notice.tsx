/**
 * The quiet line that announces neighbourhoods the city just named, with a disclosure to rename
 * one. It submits as a plain form the game turns into the engine's rename command, so the engine
 * alone decides whether a name is free and short enough.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { Select } from "@sdxc/ui";
import { css } from "remix/component";

import type { WorldChange } from "~/app/services/simulation/changes";
import type { Command } from "~/app/services/simulation/commands";
import type { Neighbourhood } from "~/app/services/simulation/neighbourhoods";

import type { Locale } from "./language";

import { DISPLAY_FONT, hudSurface } from "./hud";

/** Neighbourhoods the announcement names; the rest it counts. */
export const NAMES_SHOWN = 3;

/**
 * The announcement's sentence, naming the first `NAMES_SHOWN` neighbourhoods founded together and
 * counting the rest, so a city that names dozens at once still reads in one line. Rename lists all.
 */
export function foundedLine(locale: Locale, founded: ReadonlyArray<Neighbourhood>): string {
	let names = founded.slice(0, NAMES_SHOWN).map((entry) => entry.name);
	let rest = founded.length - names.length;
	if (rest > 0) names.push(locale.t("neighbourhoods.others", { count: locale.integer(rest) }));
	return locale.t("neighbourhoods.founded", {
		count: founded.length,
		names: new Intl.ListFormat(locale.tag).format(names),
	});
}

/**
 * The rename command the notice's form asks for, or null when it names no neighbourhood. The name
 * is sent as typed; the engine trims it and refuses one that is empty, too long or taken.
 */
export function readRename(data: FormData, actor: string): Command | null {
	let neighbourhood = data.get("neighbourhood");
	let name = data.get("name");
	if (typeof neighbourhood !== "string" || neighbourhood === "") return null;
	if (typeof name !== "string") return null;
	return { type: "rename-neighbourhood", actor, neighbourhood, name };
}

/**
 * The neighbourhood ids to announce after `changes`: the ones just founded, or the ones already
 * announced less any renamed since. Once a month turns the notice goes, unless `renaming`.
 */
export function announced(
	current: ReadonlyArray<string>,
	changes: ReadonlyArray<WorldChange>,
	turned: boolean,
	renaming: boolean,
): string[] {
	let fresh: string[] = [];
	let renamed = new Set<string>();
	for (let change of changes) {
		if (change.type !== "neighbourhood") continue;
		if (change.event === "founded") fresh.push(change.neighbourhood.id);
		if (change.event === "renamed") renamed.add(change.neighbourhood.id);
	}
	if (fresh.length > 0) return fresh;
	if (turned && !renaming) return [];
	return current.filter((id) => !renamed.has(id));
}

/** A small HUD button, quiet next to the announcement. */
function quietButton() {
	return css({
		border: "0",
		borderRadius: "8px",
		padding: "0.25rem 0.625rem",
		fontFamily: DISPLAY_FONT,
		fontSize: "0.8125rem",
		fontWeight: "800",
		color: "var(--hud-ink)",
		background: "var(--hud-well)",
		cursor: "pointer",
		"&:focus-visible": { outline: "3px solid var(--hud-accent)", outlineOffset: "2px" },
	});
}

/**
 * The announcement of `founded`, oldest first. Renaming opens in place: a picker when several were
 * founded together, the name field, and a save button.
 */
export function NeighbourhoodNotice(
	handle: Handle<{ founded: ReadonlyArray<Neighbourhood>; locale: Locale }>,
) {
	return () => {
		let { founded, locale } = handle.props;
		let { t } = locale;
		let first = founded[0];
		if (first === undefined) return null;
		return (
			<form
				data-neighbourhood-notice
				mix={[
					hudSurface(),
					css({
						display: "flex",
						flexWrap: "wrap",
						alignItems: "center",
						gap: "0.5rem",
						maxInlineSize: "40rem",
						padding: "0.375rem 0.5rem 0.375rem 0.75rem",
						borderRadius: "12px",
						fontSize: "0.875rem",
						pointerEvents: "auto",
					}),
				]}
			>
				<span>{foundedLine(locale, founded)}</span>
				<details
					mix={css({
						display: "flex",
						alignItems: "center",
						gap: "0.375rem",
						"&[open] > summary": { display: "none" },
					})}
				>
					<summary
						mix={[
							quietButton(),
							css({ listStyle: "none", "&::-webkit-details-marker": { display: "none" } }),
						]}
					>
						{t("neighbourhoods.rename")}
					</summary>
					<span
						mix={css({ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.375rem" })}
					>
						{founded.length === 1 ? (
							<input type="hidden" name="neighbourhood" value={first.id} />
						) : (
							<Select name="neighbourhood" aria-label={t("neighbourhoods.which")}>
								{founded.map((entry) => (
									<Select.Option key={entry.id} value={entry.id}>
										{entry.name}
									</Select.Option>
								))}
							</Select>
						)}
						<input
							type="text"
							name="name"
							required
							defaultValue={founded.length === 1 ? first.name : ""}
							aria-label={t("neighbourhoods.nameLabel")}
							autocomplete="off"
							mix={css({
								inlineSize: "12rem",
								border: "1px solid var(--hud-edge)",
								borderRadius: "8px",
								padding: "0.25rem 0.5rem",
								color: "var(--hud-ink)",
								background: "var(--hud-well)",
							})}
						/>
						<button type="submit" mix={quietButton()}>
							{t("neighbourhoods.save")}
						</button>
					</span>
				</details>
				<button
					type="button"
					data-neighbourhood-dismiss
					aria-label={t("neighbourhoods.dismiss")}
					mix={[quietButton(), css({ background: "transparent", color: "var(--hud-muted)" })]}
				>
					×
				</button>
			</form>
		);
	};
}
