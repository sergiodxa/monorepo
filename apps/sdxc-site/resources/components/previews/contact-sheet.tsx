/**
 * Live preview for `ContactSheet`: a roll of twelve half-frame prints on black paper, each
 * numbered along the rebate, the pick ringed in grease pencil, under a `FilmStrip` of the
 * same frames.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { ContactSheet, FilmStrip } from "@sdxc/ui/personal/contact-sheet";

/** The source the page shows, matching the markup below. */
const CODE = `import { ContactSheet, FilmStrip } from "@sdxc/ui/personal";

<FilmStrip aria-hidden="true">
	{frames.map((frame) => (
		<FilmStrip.Frame><img src={frame.src} alt="" /></FilmStrip.Frame>
	))}
</FilmStrip>

<ContactSheet aria-label="Roll 12, Portra 400">
	{frames.map((frame, index) => (
		<ContactSheet.Frame pick={index === 4 ? "My pick" : undefined}>
			<ContactSheet.Print><img src={frame.src} alt={frame.caption} /></ContactSheet.Print>
			<ContactSheet.Number>{index * 2 + 1} · {index * 2 + 1}A</ContactSheet.Number>
		</ContactSheet.Frame>
	))}
</ContactSheet>`;

/** Twelve frames, each a hue for its drawn scene. */
const FRAMES = [200, 210, 30, 40, 190, 280, 290, 60, 150, 160, 20, 220];

namespace Print {
	export interface Props {
		hue: number;
		/** The print's accessible name; empty for a strip that only decorates. */
		label: string;
	}
}

/** One drawn print: a sky, a horizon and a sun, in its frame's hue. */
function Print(handle: Handle<Print.Props>) {
	return () => {
		let { hue, label } = handle.props;
		return (
			<svg
				viewBox="0 0 30 40"
				role={label === "" ? undefined : "img"}
				aria-label={label === "" ? undefined : label}
				aria-hidden={label === "" ? "true" : undefined}
				preserveAspectRatio="xMidYMid slice"
			>
				<rect width="30" height="40" fill={`oklch(0.72 0.07 ${hue})`} />
				<rect y="26" width="30" height="14" fill={`oklch(0.42 0.06 ${hue})`} />
				<circle cx="20" cy="14" r="4" fill={`oklch(0.92 0.06 ${hue + 40})`} />
			</svg>
		);
	};
}

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div
			mix={[
				raw({
					display: "grid",
					gap: "1.5rem",
					inlineSize: "100%",
					maxInlineSize: "44rem",
					paddingBlock: "1.5rem",
				}),
			]}
		>
			<FilmStrip aria-hidden="true">
				{FRAMES.slice(0, 8).map((hue) => (
					<FilmStrip.Frame>
						<Print hue={hue} label="" />
					</FilmStrip.Frame>
				))}
			</FilmStrip>
			<ContactSheet aria-label="Roll 12, Portra 400">
				{FRAMES.map((hue, index) => (
					<ContactSheet.Frame pick={index === 4 ? "My pick" : undefined}>
						<ContactSheet.Print>
							<Print hue={hue} label={`Frame ${index * 2 + 1}`} />
						</ContactSheet.Print>
						<ContactSheet.Number>
							{index * 2 + 1} · {index * 2 + 1}A
						</ContactSheet.Number>
					</ContactSheet.Frame>
				))}
			</ContactSheet>
		</div>
	),
};
