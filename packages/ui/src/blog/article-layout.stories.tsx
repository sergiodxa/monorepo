/**
 * A post with its outline beside it, the same post under a display headline as wide as both, and a
 * note with no headings and so no outline.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { fg } from "@sdxc/u/color";
import { vstack } from "@sdxc/u/layout";
import { m, p } from "@sdxc/u/size";
import { leading, text, weight } from "@sdxc/u/typography";

import { Typeset } from "../components/typeset.js";
import { StoryPage } from "../test/story-page.js";

import { ArticleLayout } from "./article-layout.js";
import { AuthorCard } from "./author-card.js";

/** A post's sections, each a heading the outline lists and a paragraph under it. */
const SECTIONS = [
	{
		id: "why",
		title: "Why a slower build",
		level: 2,
		body: "The first build after a clean checkout took four minutes. Most of that time went to work the last build had already done, so the question was what to keep between runs.",
	},
	{
		id: "cache",
		title: "What the cache keeps",
		level: 2,
		body: "The cache keeps each step's output under a key made from its inputs. A step whose inputs have not changed copies its output back instead of running again.",
	},
	{
		id: "keys",
		title: "Choosing the keys",
		level: 3,
		body: "A key that leaves out an input serves stale output; a key that includes too much never hits. The lock file, the step's own source and its flags were enough.",
	},
	{
		id: "after",
		title: "Afterwards",
		level: 2,
		body: "A build with nothing changed now replays in under a second, and a one-file change rebuilds only the steps that file feeds.",
	},
];

/** The headings the bar and the rail list. */
const OUTLINE = SECTIONS.map(({ id, title, level }) => ({ id, text: title, level }));

/** The author, closing a post. */
function Byline() {
	return () => (
		<AuthorCard>
			<AuthorCard.Portrait initials="MH" />
			<AuthorCard.Details>
				<AuthorCard.Name href="/about">Maren Holt</AuthorCard.Name>
				<AuthorCard.Subtitle>Editor</AuthorCard.Subtitle>
			</AuthorCard.Details>
		</AuthorCard>
	);
}

/** One section of the post at its own heading level. */
function PostSection(handle: Handle<{ id: string; title: string; level: number; body: string }>) {
	return () => {
		let { id, title, level, body } = handle.props;
		return (
			<>
				{level === 3 ? <h3 id={id}>{title}</h3> : <h2 id={id}>{title}</h2>}
				<p>{body}</p>
			</>
		);
	};
}

/** The post's text. */
function PostBody() {
	return () => (
		<ArticleLayout.Body>
			<Typeset preset="reading">
				{SECTIONS.map((section) => (
					<PostSection key={section.id} {...section} />
				))}
			</Typeset>
		</ArticleLayout.Body>
	);
}

export default {
	withOutline: () => (
		<StoryPage>
			<div mix={p(6)}>
				<ArticleLayout outline={OUTLINE}>
					<ArticleLayout.Header mix={vstack({ gap: 3, align: "stretch" })}>
						<p mix={[m(0), text("sm"), weight("medium"), fg("brand")]}>Article</p>
						<h1 mix={[m(0), text("3xl"), leading("tight"), weight("bold"), fg("neutral.emphasis")]}>
							Making the build remember
						</h1>
						<p mix={[m(0), text("lg"), leading("relaxed"), fg("neutral")]}>
							What a content-keyed cache keeps between runs, and how to pick its keys.
						</p>
					</ArticleLayout.Header>
					<ArticleLayout.Bar>Contents</ArticleLayout.Bar>
					<PostBody />
					<ArticleLayout.Footer>
						<Byline />
					</ArticleLayout.Footer>
					<ArticleLayout.Rail>
						<ArticleLayout.Outline />
					</ArticleLayout.Rail>
				</ArticleLayout>
			</div>
		</StoryPage>
	),
	displayHeadline: () => (
		<StoryPage>
			<div mix={p(6)}>
				<ArticleLayout outline={OUTLINE}>
					<ArticleLayout.Header span="full" mix={vstack({ gap: 4, align: "stretch" })}>
						<h1 mix={[m(0), text("4xl"), leading("tight"), weight("bold"), fg("neutral.emphasis")]}>
							Making the build remember what it already did an hour ago
						</h1>
						<p mix={[m(0), text("lg"), leading("relaxed"), fg("neutral")]}>
							What a content-keyed cache keeps between runs, and how to pick its keys.
						</p>
					</ArticleLayout.Header>
					<ArticleLayout.Bar>Contents</ArticleLayout.Bar>
					<PostBody />
					<ArticleLayout.Rail>
						<ArticleLayout.Outline />
					</ArticleLayout.Rail>
				</ArticleLayout>
			</div>
		</StoryPage>
	),
	shortNote: () => (
		<StoryPage>
			<div mix={p(6)}>
				<ArticleLayout>
					<ArticleLayout.Header mix={vstack({ gap: 3, align: "stretch" })}>
						<h1 mix={[m(0), text("3xl"), leading("tight"), weight("bold"), fg("neutral.emphasis")]}>
							Notes toward a slower web
						</h1>
					</ArticleLayout.Header>
					<ArticleLayout.Body>
						<Typeset preset="reading">
							<p>
								A page that loads in half a second and holds a reader for ten minutes is judged on
								the ten minutes. The width of the column, the space between lines and a link that
								says where it goes do more for that reader than another hundred milliseconds.
							</p>
							<p>
								So the work moved: fewer scripts to defer, more sentences to cut, and a type size
								picked by reading on it for an evening.
							</p>
						</Typeset>
					</ArticleLayout.Body>
					<ArticleLayout.Footer>
						<Byline />
					</ArticleLayout.Footer>
				</ArticleLayout>
			</div>
		</StoryPage>
	),
} satisfies Stories;
