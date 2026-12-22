/**
 * Top-level route table for the blog, joining the public pages with the auth,
 * feed, and CMS sub-trees so every URL resolves from one declaration.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { del, form, get, post, put, route } from "remix/routes";

import atom from "~/routes/atom";
import auth from "~/routes/auth";
import cms from "~/routes/cms";
import jsonFeed from "~/routes/json-feed";
import rss from "~/routes/rss";

/**
 * Entry point the router resolves every blog URL against.
 */
export default route({
	feed: get("/"),
	colors: get("/colors"),
	/** The short sponsor URL shared in the wild, which redirects to `sponsors`. */
	sponsor: get("/sponsor"),
	/** The case for sponsoring, and who sponsors the author now and did before. */
	sponsors: get("/sponsors"),
	/** Where GitHub reports a sponsorship change, so the roster refreshes without waiting. */
	sponsorsWebhook: post("/webhooks/sponsors"),

	wellKnown: route({
		webFinger: get("/.well-known/webfinger"),
		avatar: get("/.well-known/avatar"),
	}),

	/**
	 * The blog's one ActivityPub actor and its endpoints. The ids in
	 * `config/activitypub.ts` name these paths on the canonical origin, and remote servers
	 * cache them, so they never move.
	 */
	activityPub: route("/activitypub", {
		inbox: post("/inbox"),
		documents: route({
			actor: get("/actor"),
			outbox: get("/outbox"),
			followers: get("/followers"),
			following: get("/following"),
		}),
	}),

	/** The NodeInfo 2.1 document `/.well-known/nodeinfo` links to, describing the server. */
	nodeInfo: get("/nodeinfo/2.1"),

	sitemap: get("/sitemap.xml"),

	/** The dependency health report an uptime monitor polls. */
	health: get("/health"),

	/**
	 * The Webmention endpoint every page advertises, taking form-encoded `source` and
	 * `target` from other sites that link to a post here.
	 */
	webmention: post("/webmention"),

	/**
	 * The Model Context Protocol endpoint, plus the page explaining it. `form()`
	 * answers both an agent's `POST` and a browser's `GET` to `/mcp`, so pasting
	 * the URL in a browser renders the explainer at the same address.
	 */
	mcp: form("/mcp"),

	/**
	 * The same page as Markdown, for a reader who would rather read it the way the
	 * agents it describes do. Declared on its own route, keeping `POST` matching
	 * only `/mcp` — the one path MCP clients speak to and the exemption keys on.
	 */
	mcpMarkdown: get("/mcp.md"),

	/**
	 * A showcase of the apps the author ships — Wakaba, Encore, Uptime and Reader — plus the
	 * same list as Markdown.
	 */
	apps: get("/apps"),
	appsMarkdown: get("/apps.md"),

	/** Encore's pages, every one in the app's own look. */
	encore: {
		/**
		 * Encore's landing, the Marketing URL of its App Store listing, in English, Argentine
		 * Spanish or Japanese.
		 */
		landing: get("/apps/encore"),
		/**
		 * The support page the Encore App Store listings link to. `form()` serves the page on
		 * `GET` and takes the support request on `POST` at the same address, so a failed
		 * submission re-renders where the visitor already is.
		 */
		support: form("/apps/encore/support"),
		/**
		 * Encore's privacy policy, which the App Store listings and the support form link to,
		 * plus the same policy as Markdown on its own route.
		 */
		privacy: get("/apps/encore/privacy"),
		privacyMarkdown: get("/apps/encore/privacy.md"),
	},

	/** Wakaba's pages, every one in the app's own look rather than the blog's. */
	wakaba: {
		/** Wakaba's landing, the Marketing URL of its App Store listing. */
		landing: get("/apps/wakaba"),
		/**
		 * The Wakaba support page, its listing's Support URL: the form on `GET`, a support
		 * request on `POST` at the same address, so a failed submission re-renders where the
		 * visitor is.
		 */
		support: form("/apps/wakaba/support"),
		/** Wakaba's privacy policy, plus the same policy as Markdown on its own route. */
		privacy: get("/apps/wakaba/privacy"),
		privacyMarkdown: get("/apps/wakaba/privacy.md"),
	},

	/** Malfoid Stickers' pages, every one in the sticker pack's own look. */
	malfoid: {
		/**
		 * Malfoid Stickers' landing, the Marketing URL of its App Store listing, drawn in the
		 * sticker pack's own emerald-and-ivory look around its real artwork.
		 */
		landing: get("/apps/malfoid"),
		/**
		 * The Malfoid Stickers support page, its listing's Support URL: the form on `GET`, a support
		 * request on `POST` at the same address, so a failed submission re-renders where the visitor is.
		 */
		support: form("/apps/malfoid/support"),
		/** Malfoid Stickers' privacy policy, plus the same policy as Markdown on its own route. */
		privacy: get("/apps/malfoid/privacy"),
		privacyMarkdown: get("/apps/malfoid/privacy.md"),
	},

	/**
	 * Malfoid Puzzle's pages, the sliding puzzle game's own, in its emerald and gold look. The
	 * three HTML pages are the Marketing, Support and Privacy Policy URLs of its App Store listing,
	 * so their paths never change.
	 */
	malfoidPuzzle: {
		landing: get("/apps/malfoid/puzzle"),
		/**
		 * Answers to the questions players ask and the support form: the form on `GET`, a request on
		 * `POST` at the same address, so a failed submission re-renders where the visitor is.
		 */
		support: form("/apps/malfoid/puzzle/support"),
		/** The game's privacy policy, plus the same policy as Markdown on its own route. */
		privacy: get("/apps/malfoid/puzzle/privacy"),
		privacyMarkdown: get("/apps/malfoid/puzzle/privacy.md"),
	},

	/**
	 * The press kit sent to events and podcasts that need the author's bio and photos, which
	 * takes invitations on `POST` at the same address, plus the same kit as Markdown, which
	 * pastes cleanly into a speaker form.
	 */
	press: form("/press"),
	pressMarkdown: get("/press.md"),

	/**
	 * Who the author is, what he works on and how he got here, in either language, plus the
	 * same page as Markdown.
	 */
	about: get("/about"),
	aboutMarkdown: get("/about.md"),

	/**
	 * What the author is focused on at this point in his life, in either language, plus the
	 * same page as Markdown.
	 */
	now: get("/now"),
	nowMarkdown: get("/now.md"),

	/**
	 * The hardware, editor, stack and services the author works with, plus the same list as
	 * Markdown.
	 */
	uses: get("/uses"),
	usesMarkdown: get("/uses.md"),

	/**
	 * The author's résumé in either language, plus the same résumé as Markdown; the typeset PDF
	 * of each language is a static file under `/resume/`.
	 */
	resume: get("/resume"),
	resumeMarkdown: get("/resume.md"),

	/**
	 * Each kind's topic, at the root under the slug the kind registry names, served by the
	 * shared topic controller; its feeds are `rss.topic`, `atom.topic` and `jsonFeed.topic`.
	 * A new kind adds its page here and maps it with `kindTopic()` in the router.
	 */
	articles: get("/articles"),
	tutorials: get("/tutorials"),
	bookmarks: get("/bookmarks"),
	glossary: get("/glossary"),
	releases: get("/releases"),
	notes: get("/notes"),
	til: get("/til"),

	/** Every topic, kinds' and author's, by title. */
	topics: get("/topics"),
	/** An author's topic: its page, or its feed with `.rss`, `.atom` or `.json`. */
	topic: get("/topics/:slug(.:ext)"),

	/**
	 * Full-text search over published articles, tutorials and glossary entries. A plain
	 * `GET` form submits `?q=`, so a results page is a URL a reader can share or bookmark.
	 */
	search: get("/search"),

	/**
	 * The search dialog's body, loaded into the `<Frame>` every public page carries: the
	 * search box and the top matches for `?q=`, re-requested as the visitor types.
	 */
	searchFrame: get("/frames/search"),

	/** Every published story, with its cover and how far it has come. */
	stories: get("/stories"),
	/** A story's page: its cover, summary and chapters by part. */
	story: get("/stories/:story"),
	/** A story's characters, each with the card a chapter opens and the chapter they first speak in. */
	storyCast: get("/stories/:story/characters"),
	/**
	 * One chapter at `/stories/:story/<number>-<slug>`. The number alone is a short link that
	 * redirects there, short enough to type from an app that does not make links clickable.
	 */
	chapter: get("/stories/:story/:chapter"),
	/** Counts one anonymous read of a chapter, sent once per browser when a reader reaches its end. */
	chapterRead: post("/stories/:story/:chapter/read"),
	/**
	 * A chapter's kudos: `GET` is the button as one reader sees it, which the reading page frames,
	 * and `POST` gives the reader's kudos or takes them back, with no account.
	 */
	chapterKudos: form("/stories/:story/:chapter/kudos"),
	/** A story's chapters as RSS, newest first, beside its page as `/articles.rss` is beside `/articles`. */
	storyFeed: get("/stories/:story.rss"),
	/** The whole story as an EPUB of every chapter out, in plain book typography. */
	storyEbook: get("/stories/:story.epub"),
	/** One part of a story, such as a school year, as an EPUB; the part by its 1-based position. */
	partEbook: get("/stories/:story/parts/:part.epub"),
	/** A story's cover or chapter image, by the file name the CMS stored it under. */
	storyMedia: get("/media/stories/*file"),
	/**
	 * A story's own comments, or one chapter's: the thread on `GET`, personal and never cached,
	 * which the reading page loads into itself (`?frame` answers the thread alone, `?block=` one
	 * paragraph's), and a new comment on `POST`. Signing in is needed to write, never to read.
	 */
	storyComments: form("/stories/:story/comments"),
	chapterComments: form("/stories/:story/:chapter/comments"),
	/** Published comments per paragraph of a chapter, the same for every reader, as JSON. */
	chapterCommentCounts: get("/stories/:story/:chapter/comments.json"),
	/** The signed-in reader's own comment: `PUT` edits it within 15 minutes, `DELETE` removes it. */
	storyComment: {
		update: put("/stories/comments/:id"),
		destroy: del("/stories/comments/:id"),
	},
	/** Likes a comment or takes the like back, with no account. */
	commentLike: post("/stories/comments/:id/like"),
	/** Where a reply email's stop link leads, signed for one commenter; it needs no session. */
	replyEmails: form("/stories/reply-emails/:token"),

	post: get("/:postType/:postSlug(.:ext)"),
	postRelated: get("/frames/posts/:postType/:postSlug/related"),

	auth,

	rss,
	atom,
	jsonFeed,

	cms: route("/cms", cms),
	/** Where the identity provider pushes its security events (RFC 8935), at its default address. */
	securityEvents: post("/.well-known/security-events"),
	/** Where browsers report Content Security Policy violations, named by `Reporting-Endpoints`. */
	cspReports: post("/reports/csp"),
	/** The crawl rules and AI usage preferences, served as robots.txt. */
	robots: get("/robots.txt"),
	/**
	 * Signs a local run in as the seeded admin. Its guard answers 404 unless `DEV_LOGIN=true`
	 * and the request is on a loopback host, so production never serves it.
	 */
	devLogin: form("/dev/login"),
});
