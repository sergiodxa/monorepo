/**
 * `stories recolor`: gives a story's cast the speech colors the current palette assigns, in the
 * cast's stored order. Colors are unique per story, so every color is first set to a placeholder;
 * the same cast always gets the same colors, so running it twice is safe.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createCommand, failure, success } from "@sdxc/cli";
import { Models } from "@sdxc/data-model/cli";
import { isFailure } from "@sdxc/result";

import type { BlogModels } from "~/app/models";

import commandset from "~/app/commands";
import { castColors } from "~/app/services/stories/cast";

/** Prints each character with their new colors. */
export default createCommand(commandset.stories.recolor, async (ctx) => {
	let models = ctx.require(Models) as BlogModels;
	let story = await models.stories.findBySlug(ctx.flags.story);
	if (story === null) return failure(new Error(`No story ${ctx.flags.story}`));

	let voices = await models.storyCharacters.inStory(story.id);
	let colors = castColors(voices.map((voice) => voice.slug));
	for (let voice of voices) {
		let cleared = await models.storyCharacters.update(voice.id, {
			color_light: `unset-${voice.id}`,
			color_dark: `unset-${voice.id}`,
		});
		if (isFailure(cleared)) return failure(cleared.error);
	}
	for (let [index, voice] of voices.entries()) {
		let { light, dark } = colors[index]!;
		let updated = await models.storyCharacters.update(voice.id, {
			color_light: light,
			color_dark: dark,
		});
		if (isFailure(updated)) return failure(updated.error);
		ctx.stdout(`${voice.name}\t${light}\t${dark}\n`);
	}
	return success();
});
