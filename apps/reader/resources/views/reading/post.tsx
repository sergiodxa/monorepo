/**
 * One post as its page draws it: its title, where it came from and what to do with it, the
 * episode it may carry, and the article behind its link, or why there is none.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { BookmarkCheckIcon, BookmarkIcon } from "@sdxc/icons";
import { borderEdge, fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { flex, flexWrap, gap, items, vstack } from "@sdxc/u/layout";
import { is, maxIs, mi, pbe, pbs } from "@sdxc/u/size";
import { hover } from "@sdxc/u/state";
import { font, leading, text, textDecoration, weight } from "@sdxc/u/typography";
import { HeadingScope, LinkButton, Text } from "@sdxc/ui";
import { Empty } from "@sdxc/ui/app";
import { OptimisticToggle } from "@sdxc/ui/app/optimistic-toggle";
import { Frame } from "remix/component";

import type { FeedStore } from "~/app/models/feed-store";
import type { UserStore } from "~/app/models/user-store";
import type { Article as Extracted, ArticleOutcome } from "~/app/services/article";

import { exactDate } from "~/app/http/controllers/timeline-entries";
import { SHELF_FULL_STATUS } from "~/resources/components/post-marks";
import Article from "~/resources/views/article";
import OutboundMark from "~/resources/views/outbound-mark";
import routes from "~/routes/web";
/**
 * Width of the post's reading column: about seventy characters of the reading face at the
 * article's size, the measure a long text is comfortable to follow at.
 */
const READING_COLUMN = "40rem";

/** The sentence an attempt that produced no article is reported in. */
function outcomeCopy(intl: I18n, outcome: ArticleOutcome): string {
	if (outcome === "refused") return intl.t("post.article.refused");
	if (outcome === "timeout") return intl.t("post.article.timeout");
	return intl.t("post.article.empty");
}

/** What the feed itself gave of the post, set in the reading face. */
function Excerpt(handle: Handle<{ summary: string | null }>) {
	return () => {
		let { summary } = handle.props;
		if (!summary) return null;

		return (
			<Text mix={[font("reading"), text("lg"), leading("relaxed"), fg("neutral")]}>{summary}</Text>
		);
	};
}

/**
 * The article itself, or the one sentence saying why there is none. Both are rendered
 * states and both answer `200`: a site that refused is news about the site, and the post's
 * own excerpt and link are already on the page above this.
 */
export function ArticleBody(
	handle: Handle<{
		intl: I18n;
		/** What the last fetch brought, or `null` for a post nothing was fetched for. */
		article: Extracted | null;
		/** Who the feed says wrote the post, which the header above already names. */
		author: string | null;
		/** What the feed itself gave, which stands in where no article is coming. */
		summary: string | null;
	}>,
) {
	return () => {
		let { article, author, intl, summary } = handle.props;

		if (article === null || article.html === null) {
			return (
				<div mix={[vstack(), gap(4)]}>
					<Excerpt summary={summary} />
					<Text mix={[text("sm"), fg("neutral.muted")]}>
						{article === null ? intl.t("post.article.empty") : outcomeCopy(intl, article.outcome)}
					</Text>
				</div>
			);
		}

		return (
			<div mix={[vstack(), gap(2)]}>
				{article.byline && !author && (
					<Text mix={[text("sm"), fg("neutral.muted")]}>
						{intl.t("post.article.byline", { byline: article.byline })}
					</Text>
				)}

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

/** What stands on the page of a post the reader does not have. */
export function PostNotFound(handle: Handle<{ intl: I18n }>) {
	return () => {
		let { intl } = handle.props;

		return (
			<HeadingScope level={2}>
				<Empty>
					<Empty.Title>{intl.t("post.notFound.title")}</Empty.Title>
					<Empty.Description>{intl.t("post.notFound.description")}</Empty.Description>
					<Empty.Action>
						<LinkButton href={routes.reading.index.href()} size="sm">
							{intl.t("post.notFound.back")}
						</LinkButton>
					</Empty.Action>
				</Empty>
			</HeadingScope>
		);
	};
}

export namespace PostPage {
	export interface Props {
		intl: I18n;
		locale: string;
		post: UserStore.OpenedPost;
		/** Whether whoever is here may keep the post. */
		changesPosts: boolean;
		/** The page the keeping form returns to, which is the page being rendered. */
		returnTo: string;
		/** The article already at hand, or `null` for one that has yet to be fetched. */
		article: Extracted | null;
		/** Where the article is fetched as a fragment once the page is on screen. */
		articleSrc: string;
	}
}

/**
 * Renders the post in one column at a measure made for reading. An article already at hand is
 * printed with it, and one still to fetch arrives in a frame under the feed's own excerpt.
 */
export default function PostPage(handle: Handle<PostPage.Props>) {
	return () => {
		let { article, articleSrc, changesPosts, intl, locale, post, returnTo } = handle.props;
		let { enclosure, extract, feed, fullText, item } = post;

		/** The post has an address, the reader's tier carries extraction, and the switch is on. */
		let mayExtract = item.url !== null && extract;

		return (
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
								{feed.title}
							</a>
						)}

						{feed && <span aria-hidden="true">·</span>}

						<time dateTime={new Date(item.publishedAt).toISOString()}>
							{exactDate(item.publishedAt, locale)}
						</time>

						{item.author && (
							<>
								<span aria-hidden="true">·</span>
								<span>{intl.t("timeline.byAuthor", { author: item.author })}</span>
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
								overflowWrap: "anywhere",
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
						{changesPosts && (
							<OptimisticToggle
								action={routes.items.save.href({ itemId: item.id })}
								name="saved"
								pressed={item.savedAt !== null}
								fields={{ returnTo: returnTo }}
								labels={{
									label: intl.t("timeline.save"),
									pressed: intl.t("timeline.unsave"),
									failed: intl.t("timeline.saveFailed"),
									refused: { [SHELF_FULL_STATUS]: intl.t("timeline.saveFull") },
								}}
							>
								<OptimisticToggle.On>
									<span style="display: flex; align-items: center; gap: 0.375rem;">
										<BookmarkCheckIcon size={16} />
										{intl.t("timeline.unsave")}
									</span>
								</OptimisticToggle.On>
								<OptimisticToggle.Off>
									<span style="display: flex; align-items: center; gap: 0.375rem;">
										<BookmarkIcon size={16} />
										{intl.t("timeline.save")}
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
								{intl.t("post.original")}
								<OutboundMark />
							</LinkButton>
						)}
					</div>

					{changesPosts && (
						<Text mix={[text("xs"), fg("neutral.muted")]}>{intl.t("post.saveKeeps")}</Text>
					)}
				</header>

				{/**
				 * The episode, where the post came with one. It is on this page and on no row
				 * of a list: a row is one line and a player is not.
				 */}
				{enclosure && (
					<MediaPlayer
						enclosure={enclosure}
						label={intl.t("post.media.label")}
						unsupported={intl.t("post.media.unsupported")}
						download={intl.t("post.media.download")}
					/>
				)}

				<HeadingScope level={2}>
					<section
						aria-label={intl.t("post.article.heading")}
						mix={[
							vstack(),
							gap(4),
							pbs(6),
							borderEdge("block-start", { color: "neutral.border", width: 1 }),
						]}
					>
						{!mayExtract && (
							<>
								<Excerpt summary={item.summary} />
								<Text mix={[text("sm"), fg("neutral.muted")]}>
									{fullText ? intl.t("post.article.empty") : intl.t("post.article.upgrade")}
								</Text>
							</>
						)}

						{mayExtract && article !== null && (
							<ArticleBody
								intl={intl}
								article={article}
								author={item.author}
								summary={item.summary}
							/>
						)}

						{mayExtract && article === null && (
							<Frame
								src={articleSrc}
								loading="lazy"
								fallback={
									<div mix={[vstack(), gap(4)]}>
										<Excerpt summary={item.summary} />
										<Text mix={[text("sm"), fg("neutral.muted")]}>
											{intl.t("post.article.pending")}
										</Text>
									</div>
								}
							/>
						)}
					</section>
				</HeadingScope>
			</article>
		);
	};
}
