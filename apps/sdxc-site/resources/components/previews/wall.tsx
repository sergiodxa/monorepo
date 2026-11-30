/**
 * Live preview for `Wall`: a scrapbook hang of five pieces, each spanning its own columns,
 * some dropped below the row and tilted, held up with `Tape`, which straighten under the
 * pointer and stack down one column on a phone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { Tape, Wall } from "@sdxc/ui/personal/wall";

/** The source the page shows, matching the markup below. */
const CODE = `import { Tape, Wall } from "@sdxc/ui/personal";

<Wall aria-label="On the wall this month">
	<Wall.Piece span={{ wide: 5, mid: 4 }} tilt={-2} drop="1rem">
		<Tape at="top" />
		<a href="/photographs/harbour">…a print…</a>
	</Wall.Piece>
	<Wall.Piece span={{ wide: 4, mid: 2 }} tilt={1.5}>
		<Tape at="end" />
		<a href="/records/miradouro">…a sleeve…</a>
	</Wall.Piece>
	<Wall.Piece span={{ wide: 3, mid: 2 }} tilt={3} drop="2.5rem">…</Wall.Piece>
	<Wall.Piece span={{ wide: 6, mid: 3 }} tilt={-1}>…</Wall.Piece>
	<Wall.Piece span={{ wide: 6, mid: 3 }} tilt={2} drop="1.5rem">…</Wall.Piece>
</Wall>

<Wall dense aria-label="The prints">
	<Wall.Piece span={8}>…a wide print…</Wall.Piece>
	<Wall.Piece rows={2}>…a tall print…</Wall.Piece>
</Wall>`;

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

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[raw({ inlineSize: "100%", maxInlineSize: "60rem", paddingBlock: "2rem" })]}>
			<Wall aria-label="On the wall this month">
				{PIECES.map((piece) => (
					<Wall.Piece span={piece.span} tilt={piece.tilt} drop={piece.drop}>
						<Tape at={piece.tape} />
						<a
							href={`#piece-${piece.hue}`}
							mix={[
								raw({
									display: "grid",
									gap: "0.5rem",
									padding: "0.6rem 0.6rem 0.8rem",
									backgroundColor: "var(--ui-surface-raised, Canvas)",
									boxShadow: "var(--ui-shadow-surface)",
									color: "var(--ui-neutral-fg)",
									textDecoration: "none",
									fontSize: "0.8125rem",
								}),
							]}
						>
							<span
								aria-hidden="true"
								style={`aspect-ratio: 4 / 3; background: linear-gradient(160deg, oklch(0.78 0.08 ${piece.hue}), oklch(0.45 0.1 ${piece.hue}))`}
							/>
							{piece.label}
						</a>
					</Wall.Piece>
				))}
			</Wall>
		</div>
	),
};
