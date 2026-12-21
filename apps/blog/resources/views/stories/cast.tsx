/**
 * View for a story's characters: each character's name in their color, the tagline and bio from
 * their card, and a link to the chapter they first speak in, most present first. The profiles
 * describe each character as first met, so the page reads safely before the story does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";

import { iife } from "@sdxc/iife";
import { unsafeHTML } from "remix/component";

import type { CastPage } from "~/app/services/stories/reading";

import { paragraphsOf, Pieces, Portrait } from "~/resources/components/stories/story-block";
import { voiceStyles } from "~/resources/views/stories/chapter";
import { StoryShell } from "~/resources/views/stories/parts";
import { chapterHref } from "~/resources/views/stories/story";
import routes from "~/routes/web";

/** Type contracts for the characters page. */
export namespace StoryCastView {
	/** Everything the page renders. */
	export type Model = CastPage;
}

/**
 * Creates the characters page renderer.
 *
 * @returns A view function that renders from the characters page model.
 */
export function StoryCastView() {
	return ({ model, assets }: { model: StoryCastView.Model; assets: DocumentAssets }) => {
		let { story, cast, portraits } = model;
		return (
			<StoryShell
				assets={assets}
				title={`Characters · ${story.title}`}
				description={`The characters of ${story.title}, as they first appear.`}
			>
				<style innerHTML={unsafeHTML(voiceStyles(cast.map((member) => member.character)))} />
				<main class="story-cast">
					<header>
						<p>
							<a href={routes.story.href({ story: story.slug })}>{story.title}</a>
						</p>
						<h1>Characters</h1>
					</header>
					<ul>
						{cast.map(({ character, first }) => (
							<li class={`v-${character.slug}`}>
								<div class="cast-head">
									{iife(() => {
										let portrait = portraits.get(character.id);
										return portrait ? <Portrait image={portrait} /> : null;
									})}
									<div>
										<h2>{character.name}</h2>
										{character.tagline ? <p class="tagline">{character.tagline}</p> : null}
									</div>
								</div>
								{paragraphsOf(character.bio).map((pieces) => (
									<p class="bio">
										<Pieces pieces={pieces} />
									</p>
								))}
								<p class="first">
									First appears in{" "}
									<a href={chapterHref(story.slug, first)}>
										chapter {first.number}: {first.title}
									</a>
								</p>
							</li>
						))}
					</ul>
				</main>
			</StoryShell>
		);
	};
}
