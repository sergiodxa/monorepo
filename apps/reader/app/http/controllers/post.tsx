/**
 * Post controller for `GET /reading/:feed/:item`: one post read here rather than at the
 * publisher. What the feed gave — title, author, date, excerpt and the link — is rendered
 * from the reader's own row and is complete before anything external is asked for, and the
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import { chrome } from "~/app/http/controllers/chrome";
import { FRAME_PARAM, isFrameRequest } from "~/app/http/frames";
import { getViewer } from "~/app/http/middleware/auth";
import requireUser from "~/app/http/middleware/require-user";
import { features } from "~/app/initializers/flags";
import { userStore } from "~/app/models/user-store";
import { peekArticle, readArticle } from "~/app/services/article";
import { offers } from "~/app/services/support/visited-viewer";
import AppLayout from "~/resources/layouts/app";
import PostPage, { ArticleBody, PostNotFound } from "~/resources/views/reading/post";
import routes from "~/routes/web";

/** The path this route matches, which carries the feed and the post being read. */
const Params = s.object({ feed: s.string(), item: s.string() });

/** What {@link FRAME_PARAM} carries for the piece holding the article alone. */
const FRAME_ARTICLE = "article";

/**
 * The address the article is fetched at as a fragment, which is a different URL from the
 * page itself: the page is somewhere to navigate to, this is a piece to write into it.
 *
 * @param feedId - The subscription the post came from.
 * @param itemId - The post being read.
 */
function articleSrc(feedId: string, itemId: string): string {
	let base = routes.post.href({ feed: feedId, item: itemId });
	return `${base}?${FRAME_PARAM}=${FRAME_ARTICLE}`;
}

/** GET /reading/:feed/:item — one post, and the article behind its link. */
export default createAction(routes.post, {
	middleware: [requireUser],
	async handler(ctx) {
		let viewer = getViewer();
		if (!viewer) throw new Error("requireUser must run before this handler");

		let { feed: feedId, item: itemId } = s.parse(Params, ctx.params);
		let store = userStore(viewer.id);

		let opened = await store.openPost(itemId);

		/**
		 * A post somebody else holds is as absent here as one nobody does, since the lookup
		 * runs inside this reader's own object and answers for nothing outside it.
		 */
		if (!opened || opened.item.feedId !== feedId) {
			let body = <PostNotFound intl={ctx.intl} />;

			if (isFrameRequest(ctx.request)) return ctx.render(body, { status: 404 });

			return ctx.render(
				<AppLayout
					assets={ctx.assets}
					documentTitle={ctx.intl.t("post.notFound.title")}
					heading={ctx.intl.t("post.notFound.title")}
					locale={ctx.locale}
					{...await chrome(ctx)}
				>
					{body}
				</AppLayout>,
				{ status: 404 },
			);
		}

		let { extract, item } = opened;

		/**
		 * Three things have to be true before this app asks a publisher for anything: the
		 * post has an address, the reader's tier carries extraction, and the switch is on.
		 */
		let mayExtract = item.url !== null && extract;

		/**
		 * A frame asked for the article alone, so it is answered with the article alone:
		 * everything else is already in the document this is written into.
		 */
		if (isFrameRequest(ctx.request)) {
			let article =
				mayExtract && item.url !== null
					? await readArticle({ url: item.url, summary: item.summary })
					: null;

			return ctx.render(
				<ArticleBody
					intl={ctx.intl}
					article={article}
					author={item.author}
					summary={item.summary}
				/>,
			);
		}

		/**
		 * One read, before the page is sent. A hit is the article printed with the post and
		 * no second request; a miss leaves the frame below to go and get it, which is the
		 * only shape that does not make every reader wait on an origin nobody controls.
		 */
		let held = mayExtract && item.url !== null ? await peekArticle(item.url) : null;

		/** Keeping a post goes with the switch every list follows, whoever is here. */
		let saving = await ctx.flags.get(features.savedPosts);

		return ctx.render(
			<AppLayout
				assets={ctx.assets}
				documentTitle={item.title}
				heading={item.title}
				header={false}
				locale={ctx.locale}
				{...await chrome(ctx)}
			>
				<PostPage
					intl={ctx.intl}
					locale={ctx.locale}
					post={opened}
					changesPosts={saving && offers("posts:write")}
					returnTo={ctx.url.pathname}
					article={held}
					articleSrc={articleSrc(feedId, item.id)}
				/>
			</AppLayout>,
		);
	},
});
