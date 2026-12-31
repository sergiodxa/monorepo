/**
 * The band of Malfoid Puzzle's landing that explains the rule beside real boards, and shows the
 * three difficulties to scale.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { bg, border, fg } from "@sdxc/u/color";
import { rounded, shadow } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { gap, grid, gridTemplate, items, repeat, vstack } from "@sdxc/u/layout";
import { at } from "@sdxc/u/responsive";
import { is, m, maxIs, mbs, mi, p, pbs } from "@sdxc/u/size";
import { font, leading, text, weight } from "@sdxc/u/typography";
import { Badge, Heading } from "@sdxc/ui";
import { LandingHeader, LandingSection } from "@sdxc/ui/landing";

import type { PuzzleLevel } from "~/resources/content/malfoid/puzzle";
import type { BandProps } from "~/resources/views/malfoid/puzzle/landing/band";

import { nearView } from "~/resources/views/app-pages/near-view";
import { PuzzlePhone } from "~/resources/views/malfoid/puzzle/parts";

/**
 * How it plays: one sentence on the rule beside two real boards, then the three difficulties,
 * each drawn as its own board with the black gap in the corner, and the hints.
 *
 * @param handle Runtime handle carrying the page's words.
 * @returns The render function producing the band.
 */
export function Play(handle: Handle<BandProps>) {
	return () => {
		let { t } = handle.props;
		return (
			<LandingSection id="play" mix={[nearView(1400)]}>
				<div
					mix={[
						grid(),
						gap(10),
						raw({ alignItems: "center" }),
						at("lg", gridTemplate({ columns: "minmax(0, 1fr) minmax(0, 1fr)" })),
					]}
				>
					<LandingHeader>
						<LandingHeader.Eyebrow>{t.play.eyebrow}</LandingHeader.Eyebrow>
						<LandingHeader.Title>{t.play.title}</LandingHeader.Title>
						<LandingHeader.Description>{t.play.body}</LandingHeader.Description>
					</LandingHeader>
					<div
						mix={[
							grid(),
							gap(4),
							gridTemplate({ columns: repeat(2, "minmax(0, 1fr)") }),
							maxIs("30rem"),
							items("start"),
							mi("auto"),
							is("full"),
						]}
					>
						<PuzzlePhone
							screen="play-at-your-pace"
							copy={t}
							sizes="(min-width: 64rem) 240px, 45vw"
						/>
						<div mix={[mbs(12)]}>
							<PuzzlePhone
								screen="a-new-challenge"
								copy={t}
								sizes="(min-width: 64rem) 240px, 45vw"
							/>
						</div>
					</div>
				</div>

				<div mix={[vstack({ gap: 6, align: "stretch" }), pbs(16)]}>
					<Heading mix={[m(0), font("display"), text("2xl"), weight("semibold")]}>
						{t.play.levelsTitle}
					</Heading>
					<ul
						mix={[
							grid(),
							gap(4),
							m(0),
							p(0),
							raw({ listStyle: "none" }),
							at("md", gridTemplate({ columns: repeat(3, "minmax(0, 1fr)") })),
						]}
					>
						{t.play.levels.map((level, index) => (
							<li
								key={level.name}
								mix={[
									grid(),
									gap(4),
									p(5),
									rounded("xl"),
									shadow("surface"),
									raw({
										backgroundColor: "var(--app-card)",
										gridTemplateColumns: "minmax(0, 1fr) auto",
										alignItems: "end",
									}),
								]}
							>
								<div mix={[vstack({ gap: 2, align: "start" })]}>
									{index === 0 ? (
										<Badge color="brand" variant="outline">
											{t.play.defaultLevel}
										</Badge>
									) : null}
									<Heading mix={[m(0), font("display"), text("xl"), weight("semibold")]}>
										{level.name}
									</Heading>
									<p mix={[m(0), text("sm"), fg("neutral.muted")]}>
										{level.columns} × {level.rows}
									</p>
									<p mix={[m(0), text("sm"), leading("relaxed"), fg("neutral")]}>{level.body}</p>
								</div>
								<Board level={level} label={t.play.boardLabel(level.columns, level.rows)} />
							</li>
						))}
					</ul>
					<div
						mix={[
							grid(),
							gap(3),
							p(6),
							rounded("xl"),
							border({ width: 1, color: "brand" }),
							bg("brand.tint"),
							at("md", p(8)),
						]}
					>
						<Heading
							mix={[m(0), font("display"), text("2xl"), weight("semibold"), fg("brand.emphasis")]}
						>
							{t.play.hints.title}
						</Heading>
						<p mix={[m(0), leading("relaxed"), fg("neutral.emphasis"), maxIs("44rem")]}>
							{t.play.hints.body}
						</p>
						<p mix={[m(0), text("sm"), leading("relaxed"), fg("neutral"), maxIs("44rem")]}>
							{t.play.hints.record}
						</p>
					</div>
				</div>
			</LandingSection>
		);
	};
}

namespace Board {
	/** Props of a difficulty's board diagram. */
	export interface Props {
		level: PuzzleLevel;
		/** What the diagram shows, for a screen reader. */
		label: string;
	}
}

/**
 * A difficulty's board as a small diagram: its columns and rows of gold-edged tiles, the last
 * one the black gap, every tile the same size so the three boards compare at a glance.
 *
 * @param handle Runtime handle carrying the level and its label.
 * @returns The render function producing the diagram.
 */
function Board(handle: Handle<Board.Props>) {
	return () => {
		let { label, level } = handle.props;
		let count = level.columns * level.rows;
		return (
			<div
				role="img"
				aria-label={label}
				mix={[
					grid(),
					gap(0.5),
					p(1),
					rounded("sm"),
					border({ width: 1, color: "brand" }),
					gridTemplate({ columns: repeat(level.columns, "1.25rem") }),
				]}
			>
				{Array.from({ length: count }, (_, index) => (
					<span
						key={index}
						mix={[
							raw({ aspectRatio: "1" }),
							index === count - 1
								? raw({ backgroundColor: "var(--puzzle-gap)" })
								: bg("brand.tint"),
							index === count - 1 ? [] : border({ width: 1, color: "brand" }),
						]}
					/>
				))}
			</div>
		);
	};
}
