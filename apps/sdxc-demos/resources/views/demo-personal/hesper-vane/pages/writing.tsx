/**
 * Short fiction and essays. Stories sit in a row of chapbooks and read on one page in the
 * reader's settings; essays are a dated contents list, each read as an article with its
 * topics and its neighbours.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { Pager } from "@sdxc/ui";
import { ReadingProgress } from "@sdxc/ui/reading";

import type { Essay, ShortStory } from "~/resources/views/demo-personal/hesper-vane/data";
import type { View } from "~/resources/views/demo-personal/hesper-vane/view";

import { opening, readingMinutes } from "~/resources/views/demo-personal/hesper-vane/content";
import { Cover } from "~/resources/views/demo-personal/hesper-vane/covers";
import {
	ESSAYS,
	formatDate,
	SHORT_STORIES,
} from "~/resources/views/demo-personal/hesper-vane/data";
import {
	focusRing,
	Fleuron,
	Frame,
	inkLink,
	PageTitle,
	pageColumn,
	quietLink,
	siteHref,
	smallCaps,
	Tags,
} from "~/resources/views/demo-personal/hesper-vane/frame";
import { Trail } from "~/resources/views/demo-personal/hesper-vane/pages/library";
import { Prose } from "~/resources/views/demo-personal/hesper-vane/prose";

namespace ShortFictionPage {
	export interface Props {
		view: View;
	}
}

/** Short fiction as chapbooks standing side by side, each with where it first appeared. */
export function ShortFictionPage(handle: Handle<ShortFictionPage.Props>) {
	return () => {
		let { view } = handle.props;
		return (
			<Frame prefs={view.prefs} current="short-fiction">
				<div mix={[pageColumn("60rem")]}>
					<PageTitle
						eyebrow="Short fiction"
						title="Stories you can finish before the kettle"
						dek="Pieces that came out whole. Some were printed in magazines first; they live here now, one page each."
					/>
					<ul
						mix={[
							raw({ listStyle: "none", margin: "0", padding: "0", display: "grid", gap: "3.5rem" }),
							media("(min-width: 46rem)", raw({ gridTemplateColumns: "1fr 1fr", gap: "4rem" })),
						]}
					>
						{SHORT_STORIES.map((story) => (
							<li mix={[vstack({ gap: 3, align: "start" })]}>
								<a
									href={siteHref(`short-fiction/${story.slug}`)}
									mix={[raw({ display: "block", inlineSize: "11rem" }), focusRing()]}
								>
									<Cover design={story.cover} label={`Cover of ${story.title}`} />
								</a>
								<Tags items={story.genres} />
								<h2
									mix={[
										raw({
											margin: "0",
											fontWeight: "400",
											fontSize: "1.625rem",
											lineHeight: "1.15",
											textWrap: "balance",
										}),
									]}
								>
									<a href={siteHref(`short-fiction/${story.slug}`)} mix={[quietLink()]}>
										{story.title}
									</a>
								</h2>
								<p mix={[raw({ margin: "0", fontStyle: "italic", color: "var(--hv-soft)" })]}>
									{story.blurb}
								</p>
								<p
									mix={[
										raw({
											margin: "0",
											fontSize: "0.9375rem",
											color: "var(--hv-soft)",
											fontVariantNumeric: "oldstyle-nums",
										}),
									]}
								>
									{story.firstAppeared === undefined
										? "First published here"
										: `First in ${story.firstAppeared}`}{" "}
									· {formatDate(story.published, "short")} · {readingMinutes(story.body)} min
								</p>
							</li>
						))}
					</ul>
				</div>
			</Frame>
		);
	};
}

namespace ShortStoryPage {
	export interface Props {
		view: View;
		story: ShortStory;
	}
}

/** One short story on one page, opening on its chapbook cover. */
export function ShortStoryPage(handle: Handle<ShortStoryPage.Props>) {
	return () => {
		let { story, view } = handle.props;
		let index = SHORT_STORIES.indexOf(story);
		let other = SHORT_STORIES[index === 0 ? 1 : 0];
		return (
			<Frame prefs={view.prefs} current="short-fiction">
				<ReadingProgress />
				<article mix={[pageColumn("52rem")]}>
					<Trail
						items={[
							{ label: "Short fiction", href: siteHref("short-fiction") },
							{ label: story.title },
						]}
					/>
					<header
						mix={[
							vstack({ gap: 3, align: "center" }),
							raw({ textAlign: "center", paddingBlock: "2.5rem 3rem" }),
						]}
					>
						<div mix={[raw({ inlineSize: "9rem", marginBlockEnd: "1rem" })]}>
							<Cover design={story.cover} />
						</div>
						<Tags items={story.genres} />
						<h1
							mix={[
								raw({
									margin: "0",
									fontWeight: "400",
									fontSize: "clamp(2rem, 6vw, 2.875rem)",
									lineHeight: "1.1",
									textWrap: "balance",
									maxInlineSize: "22ch",
								}),
							]}
						>
							{story.title}
						</h1>
						<p
							mix={[
								raw({
									margin: "0",
									fontSize: "0.9375rem",
									fontStyle: "italic",
									color: "var(--hv-soft)",
								}),
							]}
						>
							{story.firstAppeared === undefined
								? "First published here"
								: `First published in ${story.firstAppeared}`}
							, {formatDate(story.published)}
						</p>
					</header>
					<Prose body={story.body} prefs={view.prefs} />
					<footer
						mix={[
							vstack({ gap: 5, align: "center" }),
							raw({ paddingBlockStart: "3rem", textAlign: "center" }),
						]}
					>
						<Fleuron />
						{other === undefined ? null : (
							<p mix={[raw({ margin: "0", fontStyle: "italic", color: "var(--hv-soft)" })]}>
								Another, if you have the time:{" "}
								<a href={siteHref(`short-fiction/${other.slug}`)} mix={[inkLink()]}>
									{other.title}
								</a>
								.
							</p>
						)}
					</footer>
				</article>
			</Frame>
		);
	};
}

namespace EssaysPage {
	export interface Props {
		view: View;
	}
}

/**
 * Essays as a printed contents list: year in the margin, title and dek, topics and length.
 * `?topic=` narrows the list to one topic.
 */
export function EssaysPage(handle: Handle<EssaysPage.Props>) {
	return () => {
		let { view } = handle.props;
		let topic = view.context.query.get("topic");
		let shown = topic === null ? ESSAYS : ESSAYS.filter((essay) => essay.topics.includes(topic));
		let topics = [...new Set(ESSAYS.flatMap((essay) => essay.topics))].slice().sort();
		return (
			<Frame prefs={view.prefs} current="essays">
				<div mix={[pageColumn("56rem")]}>
					<PageTitle
						eyebrow="The study"
						title="Essays"
						dek="On writing in public, on the tools I make to do it, and on the place I live. Fewer than I mean to write; longer than I mean them to be."
					/>
					<nav aria-label="Topics" mix={[raw({ textAlign: "center", marginBlockEnd: "2.5rem" })]}>
						<ul
							mix={[
								raw({
									listStyle: "none",
									margin: "0",
									padding: "0",
									display: "inline-flex",
									flexWrap: "wrap",
									justifyContent: "center",
									gap: "0.25rem 1.25rem",
								}),
							]}
						>
							<li>
								<a
									href={siteHref("essays")}
									aria-current={topic === null ? "page" : undefined}
									mix={[topicLink()]}
								>
									All topics
								</a>
							</li>
							{topics.map((name) => (
								<li>
									<a
										href={`${siteHref("essays")}?topic=${encodeURIComponent(name)}`}
										aria-current={topic === name ? "page" : undefined}
										mix={[topicLink()]}
									>
										{name}
									</a>
								</li>
							))}
						</ul>
					</nav>
					<ol
						mix={[
							raw({
								listStyle: "none",
								margin: "0",
								padding: "0",
								borderBlockStart: "1px solid var(--hv-rule)",
							}),
						]}
					>
						{shown.map((essay) => (
							<li
								mix={[
									raw({
										display: "grid",
										gap: "0.5rem",
										paddingBlock: "1.75rem",
										borderBlockEnd: "1px solid var(--hv-rule)",
									}),
									media(
										"(min-width: 40rem)",
										raw({ gridTemplateColumns: "8rem minmax(0, 1fr)", gap: "2rem" }),
									),
								]}
							>
								<p
									mix={[
										smallCaps(),
										raw({
											margin: "0",
											color: "var(--hv-soft)",
											paddingBlockStart: "0.375rem",
											whiteSpace: "nowrap",
										}),
									]}
								>
									{formatDate(essay.published, "short")}
								</p>
								<div mix={[vstack({ gap: 2, align: "start" })]}>
									<h2
										mix={[
											raw({
												margin: "0",
												fontWeight: "400",
												fontSize: "1.75rem",
												lineHeight: "1.15",
											}),
										]}
									>
										<a href={siteHref(`essays/${essay.slug}`)} mix={[quietLink()]}>
											{essay.title}
										</a>
									</h2>
									<p
										mix={[
											raw({
												margin: "0",
												fontStyle: "italic",
												color: "var(--hv-soft)",
												maxInlineSize: "36rem",
											}),
										]}
									>
										{essay.dek}
									</p>
									<p
										mix={[
											hstack({ gap: 3, align: "baseline" }),
											raw({ margin: "0", flexWrap: "wrap" }),
										]}
									>
										<Tags items={essay.topics} />
										<span mix={[raw({ fontSize: "0.9375rem", color: "var(--hv-soft)" })]}>
											{readingMinutes(essay.body)} min
										</span>
									</p>
								</div>
							</li>
						))}
					</ol>
				</div>
			</Frame>
		);
	};
}

/** A topic link: small capitals, the chosen one inked and underlined. */
function topicLink() {
	return [
		quietLink(),
		smallCaps(),
		raw({ color: "var(--hv-soft)" }),
		raw({
			"&[aria-current=page]": {
				color: "var(--hv-ink)",
				textDecoration: "underline",
				textDecorationColor: "var(--hv-accent)",
				textUnderlineOffset: "0.4em",
			},
		}),
	];
}

namespace EssayPage {
	export interface Props {
		view: View;
		essay: Essay;
	}
}

/** One essay as an article, with its date, topics and the essays either side. */
export function EssayPage(handle: Handle<EssayPage.Props>) {
	return () => {
		let { essay, view } = handle.props;
		let index = ESSAYS.indexOf(essay);
		let newer = ESSAYS[index - 1];
		let older = ESSAYS[index + 1];
		return (
			<Frame prefs={view.prefs} current="essays">
				<ReadingProgress />
				<article mix={[pageColumn("52rem")]}>
					<Trail items={[{ label: "Essays", href: siteHref("essays") }, { label: essay.title }]} />
					<PageTitle
						eyebrow={`${formatDate(essay.published)} · ${readingMinutes(essay.body)} minutes`}
						title={essay.title}
						dek={essay.dek}
					/>
					<p mix={[raw({ textAlign: "center", margin: "0 0 2.5rem" })]}>
						<Tags items={essay.topics} />
					</p>
					<Prose body={essay.body} prefs={view.prefs} setting="article" />
					<p
						mix={[
							raw({
								textAlign: "center",
								fontStyle: "italic",
								color: "var(--hv-soft)",
								marginBlock: "3rem 0",
							}),
						]}
					>
						— H. V.
					</p>
					<div
						mix={[
							raw({
								marginBlockStart: "3rem",
								"--ui-pager-link-border-color": "var(--hv-rule)",
								"--ui-pager-link-fg": "var(--hv-ink)",
								"--ui-pager-link-hover-bg": "var(--hv-wash)",
								"--ui-pager-link-font-weight": "400",
								"--ui-pager-caption-fg": "var(--hv-accent)",
								"--ui-pager-link-radius": "3px",
							}),
						]}
					>
						<Pager aria-label="More essays">
							{newer === undefined ? null : (
								<Pager.Previous href={siteHref(`essays/${newer.slug}`)}>
									<Pager.Caption>Newer</Pager.Caption>
									<Pager.Label>{newer.title}</Pager.Label>
								</Pager.Previous>
							)}
							{older === undefined ? null : (
								<Pager.Next href={siteHref(`essays/${older.slug}`)}>
									<Pager.Caption>Older</Pager.Caption>
									<Pager.Label>{older.title}</Pager.Label>
								</Pager.Next>
							)}
						</Pager>
					</div>
				</article>
			</Frame>
		);
	};
}

/** An essay's first paragraph, for the teasers on the home page. */
export function essayOpening(essay: Essay): string {
	return opening(essay.body);
}
