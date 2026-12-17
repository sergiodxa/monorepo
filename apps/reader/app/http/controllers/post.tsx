/**
 * Post controller for `GET /reading/:feed/:item`: one post read here rather than at the
 * publisher. What the feed gave — title, author, date, excerpt and the link — is rendered
 * from the reader's own row and is complete before anything external is asked for, and the
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle, RemixNode } from "remix/component";

import { BookmarkCheckIcon, BookmarkIcon } from "@sdxc/icons";
import { LazyFrame } from "@sdxc/lazy-frame/ui";
import { borderEdge, fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { flex, flexWrap, gap, items, vstack } from "@sdxc/u/layout";
import { is, maxIs, mi, pbe, pbs } from "@sdxc/u/size";
import { hover } from "@sdxc/u/state";
import { font, leading, text, textDecoration, weight } from "@sdxc/u/typography";
import { HeadingScope, LinkButton, Text } from "@sdxc/ui";
import { Empty } from "@sdxc/ui/app";
import { OptimisticToggle } from "@sdxc/ui/app/optimistic-toggle";
import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import type { FeedStore } from "~/app/models/feed-store";
import type { Article as Extracted, ArticleOutcome } from "~/app/services/article";

import { chrome } from "~/app/http/controllers/chrome";
import { exactDate } from "~/app/http/controllers/timeline-entries";
import { FRAME_PARAM, isFrameRequest } from "~/app/http/frames";
import { getViewer } from "~/app/http/middleware/auth";
import requireUser from "~/app/http/middleware/require-user";
import { userStore } from "~/app/models/user-store";
import { peekArticle, readArticle } from "~/app/services/article";
import { offers } from "~/app/services/support/visited-viewer";
import { SHELF_FULL_STATUS } from "~/resources/components/post-marks";
import AppLayout from "~/resources/layouts/app";
import Article from "~/resources/views/article";
import OutboundMark from "~/resources/views/outbound-mark";
import routes from "~/routes/web";

/** The path this route matches, which carries the feed and the post being read. */
const Params = s.object({ feed: s.string(), item: s.string() });

/**
 * Width of the post's reading column: about seventy characters of the reading face at the
 * article's size, the measure a long text is comfortable to follow at.
 */
const READING_COLUMN = "40rem";

/** What {@link FRAME_PARAM} carries for the piece holding the article alone. */
const FRAME_ARTICLE = "article";

/**
 * How far ahead of the viewport the article starts arriving. Nothing: the frame sits
 * directly under the post's own excerpt, which is where the reader already is, so it is
 * fetched as the page mounts rather than on the chance of a scroll.
 */
const ARTICLE_REACH = "0px";

/** The sentence an attempt that produced no article is reported in. */
function outcomeCopy(intl: I18n, outcome: ArticleOutcome): string {
	if (outcome === "refused") return intl.t("post.article.refused");
	if (outcome === "timeout") return intl.t("post.article.timeout");
	return intl.t("post.article.empty");
}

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

/**
 * The article itself, or the one sentence saying why there is none. Both are rendered
 * states and both answer `200`: a site that refused is news about the site, and the post's
 * own excerpt and link are already on the page above this.
 */
function ArticleBody(
	handle: Handle<{
		article: Extracted | null;
		copy: string;
		/** The article's own byline, or `null` where the post's header already names its author. */
		byline: string | null;
		excerpt?: RemixNode;
	}>,
) {
	return () => {
		let { article, byline, copy, excerpt = null } = handle.props;

		if (article === null || article.html === null) {
			return (
				<div mix={[vstack(), gap(4)]}>
					{excerpt}
					<Text mix={[text("sm"), fg("neutral.muted")]}>{copy}</Text>
				</div>
			);
		}

		return (
			<div mix={[vstack(), gap(2)]}>
				{article.byline && byline && <Text mix={[text("sm"), fg("neutral.muted")]}>{byline}</Text>}

				<Article html={article.html} />
			</div>
		);
	};
}

/**
 * The post's own audio or video, played by the browser's own element. `controls` and nothing
 * else: the browser's player is keyboard operable, labelled for a screen reader, wired to
 * the operating system's media keys, present on the lock screen and remembers a playback
 */
function MediaPlayer(
	handle: Handle<{
		enclosure: FeedStore.Enclosure;
		label: string;
		unsupported: string;
		download: string;
	}>,
) {
	return () => {
		let { download, enclosure, label, unsupported } = handle.props;

		/**
		 * A publisher who attached a file and said nothing about it gets the audio element,
		 * which is what the overwhelming majority of attachments are.
		 */
		let isVideo = enclosure.type?.toLowerCase().startsWith("video/") ?? false;

		/**
		 * The link inside the element is what a browser that cannot play the file shows, which
		 * leaves the reader holding the file rather than an empty box.
		 */
		let fallback = (
			<a href={enclosure.url}>
				{unsupported} {download}
			</a>
		);

		/**
		 * Both elements go out without a `<track>`. A caption file is something a publisher
		 * would have to have written and advertised, and no feed format carries one, so a
		 * `<track>` here would point at nothing — the honest alternative to captions this app
		 */
		if (isVideo) {
			return (
				// oxlint-disable-next-line jsx-a11y/media-has-caption
				<video src={enclosure.url} controls preload="none" aria-label={label} mix={[maxIs("100%")]}>
					{fallback}
				</video>
			);
		}

		return (
			// oxlint-disable-next-line jsx-a11y/media-has-caption
			<audio src={enclosure.url} controls preload="none" aria-label={label} mix={[maxIs("100%")]}>
				{fallback}
			</audio>
		);
	};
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
			let body = (
				<HeadingScope level={2}>
					<Empty>
						<Empty.Title>{ctx.intl.t("post.notFound.title")}</Empty.Title>
						<Empty.Description>{ctx.intl.t("post.notFound.description")}</Empty.Description>
						<Empty.Action>
							<LinkButton href={routes.reading.index.href()} size="sm">
								{ctx.intl.t("post.notFound.back")}
							</LinkButton>
						</Empty.Action>
					</Empty>
				</HeadingScope>
			);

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

		let { extract, feed, fullText, item } = opened;

		/**
		 * Three things have to be true before this app asks a publisher for anything: the
		 * post has an address, the reader's tier carries extraction, and the switch is on.
		 */
		let mayExtract = item.url !== null && extract;

		/**
		 * The excerpt stands in for the article wherever no article is coming, and while one
		 * is on its way; once the article is here it would only repeat its first lines.
		 */
		let excerpt = item.summary ? (
			<Text mix={[font("reading"), text("lg"), leading("relaxed"), fg("neutral")]}>
				{item.summary}
			</Text>
		) : null;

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
					article={article}
					excerpt={excerpt}
					copy={
						article === null
							? ctx.intl.t("post.article.empty")
							: outcomeCopy(ctx.intl, article.outcome)
					}
					byline={
						item.author
							? null
							: ctx.intl.t("post.article.byline", { byline: article?.byline ?? "" })
					}
				/>,
			);
		}

		/**
		 * One read, before the page is sent. A hit is the article printed with the post and
		 * no second request; a miss leaves the frame below to go and get it, which is the
		 * only shape that does not make every reader wait on an origin nobody controls.
		 */
		let held = mayExtract && item.url !== null ? await peekArticle(item.url) : null;

		let feedTitle = feed?.title ?? "";

		return ctx.render(
			<AppLayout
				assets={ctx.assets}
				documentTitle={item.title}
				heading={item.title}
				header={false}
				locale={ctx.locale}
				{...await chrome(ctx)}
			>
				{/**
				 * One column at a measure made for reading, centred in the pane, holding the
				 * post's own heading, what it is and where it came from, and the article.
				 */}
				<article
					mix={[vstack(), gap(6), is("full"), maxIs(READING_COLUMN), mi("auto"), pbs(4), pbe(16)]}
				>
					<header mix={[vstack(), gap(4)]}>
						<div
							mix={[
								flex(),
								flexWrap("wrap"),
								items("center"),
								gap(2),
								text("sm"),
								fg("neutral.muted"),
							]}
						>
							{feed && (
								<a
									href={routes.feed.href({ feed: feed.id })}
									mix={[
										fg("neutral.emphasis"),
										weight("medium"),
										textDecoration("none"),
										hover(textDecoration("underline")),
									]}
								>
									{feedTitle}
								</a>
							)}

							{feed && <span aria-hidden="true">·</span>}

							<time dateTime={new Date(item.publishedAt).toISOString()}>
								{exactDate(item.publishedAt, ctx.locale)}
							</time>

							{item.author && (
								<>
									<span aria-hidden="true">·</span>
									<span>{ctx.intl.t("timeline.byAuthor", { author: item.author })}</span>
								</>
							)}
						</div>

						<h1
							mix={[
								font("reading"),
								weight("semibold"),
								fg("neutral.emphasis"),
								raw({
									fontSize: "clamp(1.75rem, 1.4rem + 1.5vw, 2.375rem)",
									lineHeight: "1.2",
									textWrap: "balance",
								}),
							]}
						>
							{item.title}
						</h1>

						{/**
						 * What a reader does with the post, in one row under its title: keep it, with
						 * what keeping holds said beside the mark, and go to the publisher's page.
						 */}
						<div mix={[flex(), flexWrap("wrap"), items("center"), gap(3)]}>
							{/** The mark with its name beside it, since a post's page has the room to say it. */}
							{offers("posts:write") && (
								<OptimisticToggle
									action={routes.items.save.href({ itemId: item.id })}
									name="saved"
									pressed={item.savedAt !== null}
									fields={{ returnTo: ctx.url.pathname }}
									labels={{
										label: ctx.intl.t("timeline.save"),
										pressed: ctx.intl.t("timeline.unsave"),
										failed: ctx.intl.t("timeline.saveFailed"),
										refused: { [SHELF_FULL_STATUS]: ctx.intl.t("timeline.saveFull") },
									}}
								>
									<OptimisticToggle.On>
										<span style="display: inline-flex; align-items: center; gap: 0.375rem;">
											<BookmarkCheckIcon size={16} />
											{ctx.intl.t("timeline.unsave")}
										</span>
									</OptimisticToggle.On>
									<OptimisticToggle.Off>
										<span style="display: inline-flex; align-items: center; gap: 0.375rem;">
											<BookmarkIcon size={16} />
											{ctx.intl.t("timeline.save")}
										</span>
									</OptimisticToggle.Off>
								</OptimisticToggle>
							)}

							{item.url && (
								<LinkButton
									href={item.url}
									target="_blank"
									rel="noopener noreferrer"
									variant="outline"
									color="neutral"
									size="sm"
								>
									{ctx.intl.t("post.original")}
									<OutboundMark />
								</LinkButton>
							)}
						</div>

						{offers("posts:write") && (
							<Text mix={[text("xs"), fg("neutral.muted")]}>{ctx.intl.t("post.saveKeeps")}</Text>
						)}
					</header>

					{/**
					 * The episode, where the post came with one. It is on this page and on no row
					 * of a list: a row is one line and a player is not.
					 */}
					{opened.enclosure && (
						<MediaPlayer
							enclosure={opened.enclosure}
							label={ctx.intl.t("post.media.label")}
							unsupported={ctx.intl.t("post.media.unsupported")}
							download={ctx.intl.t("post.media.download")}
						/>
					)}

					<HeadingScope level={2}>
						<section
							aria-label={ctx.intl.t("post.article.heading")}
							mix={[
								vstack(),
								gap(4),
								pbs(6),
								borderEdge("block-start", { color: "neutral.border", width: 1 }),
							]}
						>
							{!mayExtract && (
								<>
									{excerpt}
									<Text mix={[text("sm"), fg("neutral.muted")]}>
										{fullText
											? ctx.intl.t("post.article.empty")
											: ctx.intl.t("post.article.upgrade")}
									</Text>
								</>
							)}

							{mayExtract && held !== null && (
								<ArticleBody
									article={held}
									excerpt={excerpt}
									copy={outcomeCopy(ctx.intl, held.outcome)}
									byline={
										item.author
											? null
											: ctx.intl.t("post.article.byline", { byline: held.byline ?? "" })
									}
								/>
							)}

							{mayExtract && held === null && (
								<LazyFrame src={articleSrc(feedId, item.id)} rootMargin={ARTICLE_REACH}>
									{/**
									 * Styled inline: what stands in the frame travels into the browser as the
									 * island's props, where a `mix` cannot follow it.
									 */}
									<div style="display: flex; flex-direction: column; gap: 1rem;">
										{item.summary && (
											<p style="margin: 0; font-family: var(--ui-font-reading, inherit); font-size: 1.125rem; line-height: 1.7; color: var(--ui-neutral-fg);">
												{item.summary}
											</p>
										)}
										<p style="margin: 0; font-size: 0.875rem; color: var(--ui-neutral-fg-muted);">
											{ctx.intl.t("post.article.pending")}
										</p>
									</div>
								</LazyFrame>
							)}
						</section>
					</HeadingScope>
				</article>
			</AppLayout>,
		);
	},
});
