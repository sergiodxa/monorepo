/**
 * Pieces held up with tape on a wall: a scrapbook hang where each leans and drops its own way, and a
 * dense salon hang with a print two rows tall. A single pinned piece stands alone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { storyPhoto } from "../test/story-page.js";

import { Pinned, Tape, Wall } from "./wall.js";

/** Each piece: its placement, tilt, tape and what it shows. */
const PIECES: readonly {
	span: Wall.Span;
	tilt: number;
	drop: string;
	tape: "top" | "start" | "end";
	hue: number;
	label: string;
}[] = [
	{
		span: { wide: 5, mid: 4 },
		tilt: -2,
		drop: "1rem",
		tape: "top",
		hue: 220,
		label: "Harbour, 6 a.m.",
	},
	{
		span: { wide: 4, mid: 2 },
		tilt: 1.5,
		drop: "0px",
		tape: "end",
		hue: 25,
		label: "Miradouro, LP",
	},
	{
		span: { wide: 3, mid: 2 },
		tilt: 3,
		drop: "2.5rem",
		tape: "start",
		hue: 140,
		label: "Ferry key",
	},
	{ span: { wide: 6, mid: 3 }, tilt: -1, drop: "0px", tape: "top", hue: 300, label: "Night Ferry" },
	{ span: { wide: 6, mid: 3 }, tilt: 2, drop: "1.5rem", tape: "end", hue: 60, label: "Horn log" },
];

/** The dense hang's prints, whose tall and wide ones leave gaps for the small ones to fill. */
const PRINTS = [
	{ hue: 210, label: "Twelve fogs", span: 5, rows: 2, ratio: "2 / 3" },
	{ hue: 30, label: "Low tide", span: 7, rows: 1, ratio: "16 / 9" },
	{ hue: 150, label: "The bird box", span: 4, rows: 1, ratio: "4 / 3" },
	{ hue: 280, label: "Night Ferry", span: 3, rows: 1, ratio: "1" },
];

/** A picture on raised paper with its name under it, as a link to its own page. */
function Print(handle: Handle<{ hue: number; label: string; ratio?: string }>) {
	return () => {
		let { hue, label, ratio = "4 / 3" } = handle.props;
		return (
			<a
				href={`/pieces/${hue}`}
				mix={css({
					display: "grid",
					gap: "0.5rem",
					padding: "0.6rem 0.6rem 0.8rem",
					backgroundColor: "var(--ui-surface-raised, Canvas)",
					boxShadow: "var(--ui-shadow-surface)",
					color: "var(--ui-neutral-fg)",
					textDecoration: "none",
					fontSize: "0.8125rem",
				})}
			>
				<img
					src={storyPhoto(hue)}
					alt=""
					mix={css({
						display: "block",
						inlineSize: "100%",
						aspectRatio: ratio,
						objectFit: "cover",
					})}
				/>
				{label}
			</a>
		);
	};
}

export default {
	scrapbook: () => (
		<Wall
			aria-label="On the wall this month"
			mix={css({ maxInlineSize: "60rem", marginBlock: "1rem" })}
		>
			{PIECES.map((piece) => (
				<Wall.Piece key={piece.label} span={piece.span} tilt={piece.tilt} drop={piece.drop}>
					<Tape at={piece.tape} />
					<Print hue={piece.hue} label={piece.label} />
				</Wall.Piece>
			))}
		</Wall>
	),
	salon: () => (
		<Wall dense aria-label="The gallery room" mix={css({ maxInlineSize: "60rem" })}>
			{PRINTS.map((print) => (
				<Wall.Piece key={print.label} span={print.span} rows={print.rows}>
					<Print ratio={print.ratio} hue={print.hue} label={print.label} />
				</Wall.Piece>
			))}
		</Wall>
	),
	pinned: () => (
		<Pinned tilt={-3} mix={css({ maxInlineSize: "18rem", margin: "1rem" })}>
			<Tape />
			<Print hue={220} label="Harbour, 6 a.m." />
		</Pinned>
	),
} satisfies Stories;
