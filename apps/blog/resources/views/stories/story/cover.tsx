/**
 * The cover of a story's page, with the way into its first chapter.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Chapter } from "~/app/models/chapters";
import type { Story } from "~/app/models/stories";
import type { StoryImage } from "~/app/models/story-images";

import { chapterHref, StoryCover } from "~/resources/views/stories/parts";

/** The cover, with the way into the first chapter once there is one to read. */
export function Cover(
	handle: Handle<{ story: Story; cover: StoryImage | null; first: Chapter | undefined }>,
) {
	return () => {
		let { cover, first, story } = handle.props;
		return (
			<aside>
				<StoryCover story={story} cover={cover} />
				{first ? (
					<a class="story-go" href={chapterHref(story.slug, first)}>
						Start reading
						<small>
							Chapter {first.number}: {first.title}
						</small>
					</a>
				) : null}
			</aside>
		);
	};
}
