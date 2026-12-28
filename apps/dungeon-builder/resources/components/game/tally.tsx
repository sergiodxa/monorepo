/**
 * How far a dungeon went, in signs with their words beside them: the time, the éter and what was counted.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { Summary } from "~/app/models/saved-dungeons";
import type { Art, IconId } from "~/resources/art/types";
import type { Words } from "~/resources/locales/en";

import { Sign } from "./sign";

namespace Tally {
	export interface Props extends Pick<Summary, "ether" | "played" | "tally"> {
		art: Art;
		words: Words;
	}
}

/** Renders the count in one or two lines. */
export function Tally(handle: Handle<Tally.Props>) {
	return () => {
		let { art, ether, played, tally, words } = handle.props;
		let counts: { sign: IconId; name: string; value: number }[] = [
			{ sign: "ether", name: words.ether, value: Math.floor(ether) },
			{ sign: "groups", name: words.tally.groups, value: tally.groups },
			{ sign: "killed", name: words.tally.killed, value: tally.killed },
			{ sign: "escaped", name: words.tally.escaped, value: tally.escaped },
			{ sign: "lost", name: words.tally.lost, value: tally.lost },
		];
		return (
			<div mix={css({ display: "grid", gap: "6px", fontSize: "13px", color: "var(--faint)" })}>
				<p>{words.menu.playedFor(words.menu.played(played))}</p>
				<ul
					mix={css({
						display: "flex",
						flexWrap: "wrap",
						gap: "4px 14px",
						margin: "0",
						padding: "0",
						listStyle: "none",
						fontVariantNumeric: "tabular-nums",
						"& strong": { color: "var(--ink)" },
					})}
				>
					{counts.map(({ name, sign, value }) => (
						<li key={sign} mix={css({ display: "flex", alignItems: "center", gap: "5px" })}>
							<Sign art={art} id={sign} scale={1} />
							{name} <strong>{value}</strong>
						</li>
					))}
				</ul>
			</div>
		);
	};
}
