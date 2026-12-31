/**
 * A post's page for each kind of post: a tutorial with everything a body may hold, its tags and
 * related posts, an article others answered, a note, a TIL, a week's releases and an empty body.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories, StoryFrames } from "@sdxc/stories";

import type { Webmention } from "~/app/models/webmentions";

import { PostViewModel } from "~/app/http/view-models/post";
import { renderPage, STORY_PICTURE } from "~/app/test/stories";
import { PostView } from "~/resources/views/post";
import { PostRelatedView } from "~/resources/views/post-related";
import routes from "~/routes/web";

const PUBLISHED = {
	published_at: "2026-11-28T09:00:00.000Z",
	created_at: "2026-11-27T09:00:00.000Z",
};

/** A body with every block a post can hold, each long enough to test its box. */
const EVERY_BLOCK = `A tutorial opens with what the reader will have at the end, with a [link](https://example.com), some \`inline code\`, **strong words** and *softer ones*.

## Start with the route

Every sentence here is long enough to wrap on any screen, so the measure and the space between lines can be judged beside the lists and the code around it.

\`\`\`ts {% path="app/http/controllers/newsletter.ts" %}
export default createAction(routes.newsletter, async (ctx) => {
	let parsed = validate(await ctx.request.formData(), SCHEMA); // This line is long enough to scroll on a phone.
	if (isFailure(parsed)) return ctx.render(NewsletterView, { errors: parsed.error.issues });
	return redirect("/thanks");
});
\`\`\`

1. Declare the route.
2. Validate what arrives.
   - Keep what the reader typed.
   - Say what to fix.

### What travels

\`\`\`mermaid
flowchart LR
	Form --> Action
	Action --> Database
	Action --> Email
\`\`\`

> A quote that somebody else said, long enough to take a second line on every phone out there.

| Field | Why it is kept | For how long |
| ----- | -------------- | ------------ |
| Email | To answer the message | Until it is answered |
| Topic | To sort the message | Until it is answered |

![A driver in a yellow helmet](/press/sergio-xalambri-helmet.jpg)

https://example.com/an/address/that/never/breaks/because-it-has-no-spaces-at-all/and-goes-on-and-on
`;

/** An approved mention of the article, with the fields one story changes. */
function mention(id: string, fields: Partial<Webmention>): Webmention {
	return {
		id,
		created_at: "2026-12-01T10:00:00.000Z",
		updated_at: "2026-12-01T10:00:00.000Z",
		source: `https://example.com/${id}`,
		target: "https://example.com/articles/sample",
		status: "approved",
		kind: "mention",
		url: `https://example.com/${id}`,
		author_name: "Ada Lovelace",
		author_url: "https://example.com",
		author_photo: null,
		name: null,
		content_html: null,
		content_text: null,
		published_at: "2026-12-01T10:00:00.000Z",
		post_id: "sample",
		...fields,
	} as Webmention;
}

const MENTIONS: Array<Webmention> = [
	mention("like", { kind: "like", author_photo: STORY_PICTURE }),
	mention("repost", { kind: "repost", author_name: "Grace Hopper", author_photo: STORY_PICTURE }),
	mention("bookmark", { kind: "bookmark", author_name: "Katherine Johnson" }),
	mention("reply", {
		kind: "reply",
		content_html:
			"<p>I tried this on a slow connection and the page starts <em>much</em> sooner.</p>",
	}),
	mention("mention", {
		author_name: null,
		author_url: null,
		content_html:
			"<p>https://example.com/an/address/that/never/breaks/because-it-has-no-spaces-at-all/and-goes-on</p>",
	}),
];

/** The page of one post, read at the site's own address. */
function post(loaded: PostViewModel.LoadedPost, mentions: Array<Webmention> = []) {
	return renderPage(
		PostView,
		PostViewModel.page(loaded, "https://example.com/post", undefined, mentions),
	);
}

/** The related posts a tutorial's page loads. */
export const frames = {
	[routes.postRelated.href({ postType: "tutorials", postSlug: "validate-a-form" })]: () =>
		PostRelatedView()({
			model: {
				items: [
					{ href: "/tutorials/a", label: "Keep a form's answers", reason: "Also about Remix" },
					{ href: "/tutorials/b", label: "Send an email", reason: "Also about forms" },
				],
			},
		}),
} satisfies StoryFrames;

export default {
	tutorial: () =>
		post({
			postType: "tutorials",
			tags: ["Remix", "Data Schema", "A tag with quite a long name"],
			post: {
				...PUBLISHED,
				meta: {
					title: "Validate a form in Remix v3",
					slug: "validate-a-form",
					content: EVERY_BLOCK,
				},
			},
		}),
	articleWithMentions: () =>
		post(
			{
				postType: "articles",
				post: {
					...PUBLISHED,
					meta: {
						title: "Streaming HTML from a Worker before the database has answered a single query",
						slug: "streaming-html",
						content: "The first bytes decide how fast a page feels.\n\nThe rest can wait.",
					},
				},
			},
			MENTIONS,
		),
	note: () =>
		post({
			postType: "notes",
			post: {
				...PUBLISHED,
				meta: { slug: "1c", content: "Forms work before the script arrives. :rocket:" },
			},
		}),
	til: () =>
		post({
			postType: "til",
			tags: ["CSS"],
			post: {
				...PUBLISHED,
				meta: {
					title: ":has() can read a dialog's state",
					slug: "has-reads-a-dialog",
					content: "```css\nhtml:has(dialog:modal) {\n\toverflow: hidden;\n}\n```",
				},
			},
		}),
	releases: () =>
		post({
			postType: "releases",
			post: {
				...PUBLISHED,
				meta: {
					title: "Releases",
					slug: "2026-w47",
					content:
						"## [@sdxc/markdown](https://example.com) 2026.11.20\n\n- Add footnotes\n- Read a table's alignment\n\n## [@sdxc/jwt](https://example.com) 2026.11.18\n\n- Add ES512 signing keys",
				},
			},
		}),
	noContent: () =>
		post({
			postType: "articles",
			post: { ...PUBLISHED, meta: { title: "Still to write", slug: "empty", content: "" } },
		}),
} satisfies Stories;
