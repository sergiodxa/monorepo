/**
 * Drawer I, learning: what Noor is a beginner at, one spiral-notebook page per subject with
 * how far along she is, this week's practice, what is next, what is hard and who she is
 * learning from. One page, each subject addressable by its own fragment.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { Meter } from "@sdxc/ui";

import type { DemoPersonalContext } from "~/resources/views/demo-personal";

import type { Subject } from "../data/learning";

import { findAccession } from "../data/catalogue";
import { labelDate } from "../data/collections";
import { LEARNING_UPDATED, SUBJECTS } from "../data/learning";
import { column, mono, RoomHead, SERIF, Stamp } from "../parts";

namespace LearningRoom {
	export interface Props {
		context: DemoPersonalContext;
	}
}

/** The drawer's one page: an index of subjects, then a notebook page for each. */
export function LearningRoom(_handle: Handle<LearningRoom.Props>) {
	return () => (
		<div mix={[column()]}>
			<RoomHead collection="learning" count={SUBJECTS.length}>
				<p mix={[mono("0.78rem"), raw({ margin: 0, fontWeight: 700 })]}>
					Brought up to date {labelDate(LEARNING_UPDATED)}
				</p>
				<nav aria-label="Subjects">
					<ul
						mix={[
							hstack({ gap: 4 }),
							raw({ listStyle: "none", margin: 0, padding: 0, flexWrap: "wrap" }),
						]}
					>
						{SUBJECTS.map((subject) => (
							<li>
								<a href={`#${subject.slug}`} mix={[mono("0.74rem"), raw({ color: "inherit" })]}>
									{subject.name}
								</a>
							</li>
						))}
					</ul>
				</nav>
			</RoomHead>
			<ul
				data-slot="curio-notebooks"
				mix={[
					raw({
						listStyle: "none",
						margin: 0,
						padding: "3rem 0 0",
						display: "grid",
						gap: "3rem 2.5rem",
					}),
					media("(min-width: 56rem)", raw({ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" })),
				]}
			>
				{SUBJECTS.map((subject) => (
					<li>
						<NotebookPage subject={subject} />
					</li>
				))}
			</ul>
		</div>
	);
}

namespace NotebookPage {
	export interface Props {
		subject: Subject;
	}
}

/**
 * One subject on a ruled notebook page under a spiral binding: its stage stamped, progress as
 * a native meter, then the week, what is next and what is hard, each under a typed heading.
 */
function NotebookPage(handle: Handle<NotebookPage.Props>) {
	return () => {
		let { subject } = handle.props;
		return (
			<article
				id={subject.slug}
				mix={[
					vstack({ gap: 4, align: "stretch" }),
					raw({
						position: "relative",
						scrollMarginBlockStart: "2rem",
						padding: "2.6rem clamp(1.2rem, 3vw, 2rem) 1.8rem",
						backgroundColor: "var(--curio-paper)",
						backgroundImage:
							"radial-gradient(circle at 50% 0.75rem, var(--curio-wall) 0 0.38rem, transparent 0.42rem), repeating-linear-gradient(transparent 0 1.75rem, oklch(0.62 0.12 255 / 0.22) 1.75rem calc(1.75rem + 1px))",
						backgroundSize: "1.6rem 1.6rem, 100% 100%",
						backgroundRepeat: "repeat-x, repeat",
						border: "1px solid var(--curio-rule)",
						boxShadow: "0 24px 40px -32px rgb(0 0 0 / 0.6)",
					}),
				]}
			>
				<div
					mix={[hstack({ gap: 3, align: "center", justify: "between" }), raw({ flexWrap: "wrap" })]}
				>
					<span mix={[mono("0.64rem")]}>
						{findAccession("learning", subject.slug)?.number} · since {labelDate(subject.since)}
					</span>
					<Stamp color="var(--curio-learning)">{subject.stage}</Stamp>
				</div>
				<h2
					mix={[
						raw({
							margin: 0,
							fontFamily: "var(--curio-display)",
							fontWeight: 850,
							fontSize: "clamp(2rem, 4vw, 2.8rem)",
							letterSpacing: "-0.035em",
							lineHeight: 1,
						}),
					]}
				>
					{subject.name}
				</h2>
				<p
					mix={[
						raw({
							margin: 0,
							fontFamily: SERIF,
							fontStyle: "italic",
							fontSize: "1.15rem",
							lineHeight: 1.45,
						}),
					]}
				>
					Goal: {subject.goal}
				</p>
				<Meter>
					<Meter.Indicator
						value={subject.progress}
						max={100}
						aria-label={`${subject.name}, how far along`}
						mix={[raw({ "--ui-meter-fill": "var(--curio-learning)" })]}
					/>
					<Meter.ValueLabel mix={[mono("0.64rem")]}>
						About {subject.progress}% of the way
					</Meter.ValueLabel>
				</Meter>
				<dl mix={[raw({ margin: 0, display: "grid", gap: "0.9rem" })]}>
					{[
						["This week", subject.thisWeek],
						["Next", subject.next],
						["What is hard", subject.hard],
						["Learning from", subject.sources.join(" · ")],
					].map(([term, detail]) => (
						<div>
							<dt mix={[mono("0.64rem"), raw({ fontWeight: 700, color: "var(--curio-muted)" })]}>
								{term}
							</dt>
							<dd mix={[raw({ margin: 0, fontSize: "1.02rem", lineHeight: 1.5 })]}>{detail}</dd>
						</div>
					))}
				</dl>
			</article>
		);
	};
}
