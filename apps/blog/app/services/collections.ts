/**
 * What a collection topic's page shows beyond a plain topic's list: the collection with its
 * metadata, its posts as the house describes them in the order its page reads them, and a
 * story's chapters in narrative order. The topic's query stays the source of what is in it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BlogModels } from "~/app/models";
import type { House } from "~/app/services/house";
import type { TopicPost } from "~/app/services/topics";
import type { SelectTopic } from "~/database/schema";

import { readHouse } from "~/app/services/house";
import routes from "~/routes/web";

/** A chapter as a story's table of contents lists it. */
export interface ContentsEntry {
	number: string;
	title: string;
	href: string;
	/** Epoch milliseconds of its publish date, else its creation. */
	timestamp: number;
}

/** A collection's page beyond the plain topic page it builds on. */
export interface CollectionPage {
	collection: House.Collection;
	/** The posts the topic's query finds, in its order, as the house describes them. */
	members: Array<House.Post>;
	/** A story's published chapters in narrative order; empty for any other collection. */
	contents: Array<ContentsEntry>;
}

/**
 * Reads a collection topic's page, or `null` when the topic is a plain topic or its typed row
 * cannot be read, which renders it as a plain topic instead.
 *
 * @param models The invocation's models.
 * @param topic The topic the page is for.
 * @param posts The topic's matches, in its query's order.
 */
export async function collectionPage(
	models: BlogModels,
	topic: SelectTopic,
	posts: ReadonlyArray<TopicPost>,
): Promise<CollectionPage | null> {
	let house = await readHouse(models);
	let collection = house.collections.find((entry) => entry.topic.id === topic.id);
	if (collection === undefined) return null;

	let byId = new Map(house.posts.map((post) => [post.id, post]));
	let members = posts.flatMap((match) => {
		let post = byId.get(match.hit.id);
		return post === undefined ? [] : [post];
	});

	let contents: Array<ContentsEntry> = [];
	if (collection.type === "story") {
		let chapters = await models.chapters.findForStory(topic.id);
		contents = chapters.flatMap((chapter) => {
			let post = byId.get(chapter.id);
			if (post === undefined) return [];
			return [
				{
					number: chapter.meta.chapter_number,
					title: chapter.meta.title,
					href: routes.post.href({ postType: "chapters", postSlug: chapter.meta.slug }),
					timestamp: post.timestamp,
				},
			];
		});
	}

	return { collection, members, contents };
}
