/**
 * Stories of a post's own page: with its article, with the article arriving in its frame, with
 * none to show, with an episode to play, and with a title and a body wider than a phone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StoryFrames, Stories } from "@sdxc/stories";
import type { Handle } from "remix/component";

import type { UserStore } from "~/app/models/user-store";
import type { Article } from "~/app/services/article";

import { STORY_INTL, STORY_LOCALE, STORY_SIDEBAR, StoryApp } from "~/app/test/stories";
import { STORY_ARTICLE, STORY_WIDE_ARTICLE } from "~/app/test/story-article";
import { STORY_NOW } from "~/app/test/story-clock";
import { storyFeed, storyItem } from "~/app/test/story-library";
import PostPage, { ArticleBody, PostNotFound } from "~/resources/views/reading/post";
import routes from "~/routes/web";

/** Where the page asks for an article it does not hold yet. */
const ARTICLE_SRC = "/stories/article";

/** An attempt at the article, which found one unless `fields` say otherwise. */
function attempt(fields: Partial<Article> = {}): Article {
	return {
		outcome: "extracted",
		html: STORY_ARTICLE,
		title: null,
		byline: "Mara Ellison",
		storedAt: STORY_NOW,
		...fields,
	};
}

export const frames = {
	...STORY_SIDEBAR,
	[ARTICLE_SRC]: () => (
		<ArticleBody
			intl={STORY_INTL}
			article={attempt()}
			author="Mara Ellison"
			summary={storyItem().summary}
		/>
	),
} satisfies StoryFrames;

namespace Post {
	export interface Props {
		item?: Partial<UserStore.Item>;
		feed?: UserStore.FeedSummary | null;
		enclosure?: UserStore.OpenedPost["enclosure"];
		/** Whether the reader's plan carries full articles. */
		fullText?: boolean;
		article?: Article | null;
		/** Whether whoever is here may only look, as on a support visit. */
		looking?: boolean;
	}
}

/** The post's whole page, as its controller assembles it. */
function Post(handle: Handle<Post.Props>) {
	return () => {
		let {
			article = null,
			enclosure = null,
			feed = storyFeed(),
			fullText = true,
			looking = false,
		} = handle.props;
		let item = storyItem(handle.props.item);
		return (
			<StoryApp heading={item.title} header={false} path={routes.feed.href({ feed: item.feedId })}>
				<PostPage
					intl={STORY_INTL}
					locale={STORY_LOCALE}
					post={{ item, feed, enclosure, fullText, extract: fullText }}
					changesPosts={!looking}
					returnTo={routes.reading.index.href()}
					article={article}
					articleSrc={ARTICLE_SRC}
				/>
			</StoryApp>
		);
	};
}

export default {
	post: () => <Post article={attempt()} />,
	articleInItsFrame: () => <Post />,
	kept: () => <Post item={{ savedAt: STORY_NOW }} article={attempt()} />,
	siteRefused: () => <Post article={attempt({ outcome: "refused", html: null })} />,
	siteTimedOut: () => <Post article={attempt({ outcome: "timeout", html: null })} />,
	nothingMore: () => (
		<Post item={{ summary: null }} article={attempt({ outcome: "empty", html: null })} />
	),
	freePlan: () => <Post fullText={false} />,
	withoutAddress: () => <Post item={{ url: null, author: null }} />,
	episode: () => (
		<Post
			item={{ title: "Episode 41: The people who paint the lighthouses" }}
			enclosure={{
				url: "https://harbordaily.example.com/episodes/41.mp3",
				type: "audio/mpeg",
				length: 41_000_000,
			}}
			fullText={false}
		/>
	),
	video: () => (
		<Post
			item={{ title: "Four minutes on the first crossing" }}
			enclosure={{
				url: "https://harbordaily.example.com/video/crossing.mp4",
				type: "video/mp4",
				length: null,
			}}
			fullText={false}
		/>
	),
	longWords: () => (
		<Post
			item={{
				title:
					"Donaudampfschifffahrtselektrizitätenhauptbetriebswerkbauunterbeamtengesellschaft sails again, and everything the harbor changed to make room for it",
			}}
			feed={storyFeed({ title: "The Atlas of Small Coastal Weather Stations and Tide Tables" })}
			article={attempt({ html: STORY_WIDE_ARTICLE })}
		/>
	),
	supportVisit: () => <Post looking article={attempt()} />,
	notFound: () => (
		<StoryApp heading={STORY_INTL.t("post.notFound.title")}>
			<PostNotFound intl={STORY_INTL} />
		</StoryApp>
	),
} satisfies Stories;
