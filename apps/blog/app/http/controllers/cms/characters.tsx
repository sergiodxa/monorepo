/**
 * CMS controller for a story's cast: the list, with the characters the import found awaiting a
 * profile first, and each character's profile. Saving a profile marks it reviewed, which takes
 * it off the sidebar's count, and purges the story's pages, whose cards show the profile.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { isFailure, succeeded } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createAction, createController } from "remix/router";

import type { AppContext } from "~/app/initializers/router";
import type { Story } from "~/app/models/stories";
import type { StoryCharacter } from "~/app/models/story-characters";

import { flashToast } from "~/app/http/toast";
import { CharacterSchema, ImageTextSchema } from "~/app/http/validators/cms/story";
import { TAGS } from "~/app/initializers/cache";
import { imageOf } from "~/app/services/stories/reading";
import { CMSCharactersView, CMSCharacterView } from "~/resources/views/cms/characters";
import routes from "~/routes/web";

/** The story and the character a URL names, or `null` when either is missing or they differ. */
async function findCharacter(ctx: AppContext, storyId: string, id: string) {
	let [story, character] = await Promise.all([
		ctx.models.stories.find(storyId),
		ctx.models.storyCharacters.find(id),
	]);
	if (story === null || character === null || character.story_id !== story.id) return null;
	return { story, character };
}

/**
 * Renders a character's edit page, with `error` above the form after a refused save.
 *
 * @param ctx The request's context.
 * @param story The character's story.
 * @param character The character.
 * @param error Why the last save was refused, or `null`.
 */
async function renderCharacter(
	ctx: AppContext,
	story: Story,
	character: StoryCharacter,
	error: string | null = null,
): Promise<Response> {
	let image = await imageOf(ctx.models, character.image_id);
	return ctx.render(
		CMSCharacterView,
		{ story, character, image, error },
		{ status: error === null ? 200 : 422 },
	);
}

/** CMS cast screens; a save answers with a 303 back to the cast or a 422 page. */
export default createController(routes.cms.characters, {
	middleware: [],

	actions: {
		/** The story's cast in order of presence; an unknown story answers 404. */
		async index(ctx) {
			let story = await ctx.models.stories.find(ctx.params.storyId);
			if (story === null) return new Response("Story not found", { status: 404 });
			let characters = await ctx.models.storyCharacters.inStory(story.id);
			return ctx.render(CMSCharactersView, { story, characters });
		},

		/** One character's profile; an unknown character answers 404. */
		async edit(ctx) {
			let found = await findCharacter(ctx, ctx.params.storyId, ctx.params.id);
			if (found === null) return new Response("Character not found", { status: 404 });
			return renderCharacter(ctx, found.story, found.character);
		},

		/** Saves the profile and marks it reviewed, so the card readers open shows it. */
		async update(ctx) {
			let found = await findCharacter(ctx, ctx.params.storyId, ctx.params.id);
			if (found === null) return new Response("Character not found", { status: 404 });
			let { story, character } = found;
			let form = await validate(ctx.get(FormData), CharacterSchema);
			succeeded(form, "Invalid character form data");
			let name = form.data.name.trim();
			if (name === "") return renderCharacter(ctx, story, character, "A character needs a name.");

			let saved = await ctx.models.storyCharacters.update(character.id, {
				name,
				tagline: form.data.tagline.trim(),
				bio: form.data.bio.trim(),
				reviewed_at: new Date().toISOString(),
			});
			if (isFailure(saved)) return renderCharacter(ctx, story, character, saved.error.message);
			ctx.cache.purgeLater(TAGS.story(story.slug));
			flashToast(`${name} saved`);
			return redirect(routes.cms.characters.index.href({ storyId: story.id }), {
				status: redirect.Status.SeeOther,
			});
		},
	},
});

/**
 * Uploads a character's profile picture and makes it theirs; the old file stays for pages still
 * cached. The description may stay empty, since the card already names the character.
 */
export const imageAction = createAction(routes.cms.characterImage, async (ctx) => {
	let found = await findCharacter(ctx, ctx.params.storyId, ctx.params.id);
	if (found === null) return new Response("Character not found", { status: 404 });
	let { story, character } = found;
	let data = ctx.get(FormData);
	let text = await validate(data, ImageTextSchema);
	succeeded(text, "Invalid picture form data");
	let file = data.get("image");
	if (!(file instanceof File))
		return renderCharacter(ctx, story, character, "Choose an image to upload.");

	let image = await ctx.models.storyImages.upload({ storyId: story.id, file, ...text.data });
	if (isFailure(image)) return renderCharacter(ctx, story, character, image.error.message);
	await ctx.models.storyCharacters.update(character.id, { image_id: image.data.id });
	ctx.cache.purgeLater(TAGS.story(story.slug));
	flashToast(`Picture of ${character.name} uploaded`);
	return redirect(routes.cms.characters.edit.href({ storyId: story.id, id: character.id }), {
		status: redirect.Status.SeeOther,
	});
});
