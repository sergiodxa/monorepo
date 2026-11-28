/**
 * Live preview for `ArticleLayout`: a short post with its header, body and footer. When the
 * preview is wide the outline sticks in a rail beside the body; narrow it and the bar above
 * the body carries the outline instead, under its own shorter label.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { leading, text, weight } from "@sdxc/u/typography";
import { Typeset } from "@sdxc/ui";
import { AuthorCard, ArticleLayout } from "@sdxc/ui/blog";

/** The post's headings, the shape a Markdown pipeline hands the outline. */
const OUTLINE = [
	{ id: "article-preview-why", text: "Why a slower build", level: 2 },
	{ id: "article-preview-cache", text: "What the cache keeps", level: 2 },
	{ id: "article-preview-keys", text: "Choosing the keys", level: 3 },
	{ id: "article-preview-after", text: "Afterwards", level: 2 },
];

/** One paragraph per section, long enough to scroll past. */
const BODY: Record<string, string> = {
	"article-preview-why":
		"The first build after a clean checkout took four minutes. Most of that time went to work the last build had already done, so the question was what to keep between runs.",
	"article-preview-cache":
		"The cache keeps each step's output under a key made from its inputs. A step whose inputs have not changed copies its output back instead of running again.",
	"article-preview-keys":
		"A key that leaves out an input serves stale output; a key that includes too much never hits. The lock file, the step's own source and its flags were enough.",
	"article-preview-after":
		"A build with nothing changed now replays in under a second, and a one-file change rebuilds only the steps that file feeds.",
};

/** The source the page shows, matching the markup below. */
const CODE = `<ArticleLayout
	outline={[
		{ id: "why", text: "Why a slower build", level: 2 },
		{ id: "cache", text: "What the cache keeps", level: 2 },
		{ id: "keys", text: "Choosing the keys", level: 3 },
		{ id: "after", text: "Afterwards", level: 2 },
	]}
>
	<ArticleLayout.Header>
		<p>Article</p>
		<h1>Making the build remember</h1>
		<p>What a content-keyed cache keeps between runs, and how to pick its keys.</p>
	</ArticleLayout.Header>
	<ArticleLayout.Bar>Contents</ArticleLayout.Bar>
	<ArticleLayout.Body>
		<Typeset preset="reading">{body}</Typeset>
	</ArticleLayout.Body>
	<ArticleLayout.Footer>
		<AuthorCard>
			<AuthorCard.Portrait initials="MH" />
			<AuthorCard.Details>
				<AuthorCard.Name href="/about">Maren Holt</AuthorCard.Name>
				<AuthorCard.Subtitle>Editor</AuthorCard.Subtitle>
			</AuthorCard.Details>
		</AuthorCard>
	</ArticleLayout.Footer>
	<ArticleLayout.Rail>
		<ArticleLayout.Outline />
	</ArticleLayout.Rail>
</ArticleLayout>`;

/** What the preview registry reads: the source to show, and the post to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[raw({ inlineSize: "100%", paddingBlock: "1rem" })]}>
			<ArticleLayout outline={OUTLINE}>
				<ArticleLayout.Header mix={[vstack({ gap: 3, align: "stretch" })]}>
					<p mix={[m(0), text("sm"), weight("medium"), fg("brand")]}>Article</p>
					<h1 mix={[m(0), text("3xl"), leading("tight"), fg("neutral.emphasis")]}>
						Making the build remember
					</h1>
					<p mix={[m(0), text("lg"), leading("relaxed"), fg("neutral")]}>
						What a content-keyed cache keeps between runs, and how to pick its keys.
					</p>
				</ArticleLayout.Header>
				<ArticleLayout.Bar>Contents</ArticleLayout.Bar>
				<ArticleLayout.Body>
					<Typeset preset="reading">
						{OUTLINE.map((item) =>
							item.level === 3 ? (
								<>
									<h3 id={item.id}>{item.text}</h3>
									<p>{BODY[item.id]}</p>
								</>
							) : (
								<>
									<h2 id={item.id}>{item.text}</h2>
									<p>{BODY[item.id]}</p>
								</>
							),
						)}
					</Typeset>
				</ArticleLayout.Body>
				<ArticleLayout.Footer>
					<AuthorCard>
						<AuthorCard.Portrait initials="MH" />
						<AuthorCard.Details>
							<AuthorCard.Name href="#">Maren Holt</AuthorCard.Name>
							<AuthorCard.Subtitle>Editor</AuthorCard.Subtitle>
						</AuthorCard.Details>
					</AuthorCard>
				</ArticleLayout.Footer>
				<ArticleLayout.Rail>
					<ArticleLayout.Outline />
				</ArticleLayout.Rail>
			</ArticleLayout>
		</div>
	),
};
