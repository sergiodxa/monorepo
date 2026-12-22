/**
 * HTTP controller for a chapter's kudos: the button as one reader sees it, which the cached
 * reading page frames at its end, and the tap that gives kudos or takes them back. No account
 * is needed; a signed, random cookie set with the first kudos remembers a signed-out reader.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Cookie } from "remix/cookie";

import { randomToken } from "@sdxc/crypto";
import { redirect } from "@sdxc/http/response";
import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createCookie } from "remix/cookie";
import { createController } from "remix/router";

import type { AppContext } from "~/app/initializers/router";
import type { Chapter } from "~/app/models/chapters";
import type { Story } from "~/app/models/stories";
import type { KudosReader } from "~/app/services/stories/kudos";

import { storyNotFound } from "~/app/http/controllers/story";
import { getAuthUser } from "~/app/http/middleware/auth";
import { getEnv } from "~/app/http/middleware/env";
import { ChapterParamsSchema, chapterSegment } from "~/app/http/validators/stories";
import { KudosSchema } from "~/app/http/validators/story-kudos";
import { commentTarget } from "~/app/services/stories/comments";
import { giveKudos, kudosGiven, voterHashes } from "~/app/services/stories/kudos";
import { KUDOS_ID } from "~/resources/components/stories/kudos-section";
import { ChapterKudosView } from "~/resources/views/stories/kudos";
import { chapterHref } from "~/resources/views/stories/story";
import routes from "~/routes/web";

/** How long a reader's cookie lasts, in seconds: 400 days, the longest browsers keep one. */
const COOKIE_TTL_SECONDS = 400 * 24 * 60 * 60;

/** The button as one reader sees it, so no cache anywhere keeps it. */
const KUDOS_HEADERS = { "cache-control": "no-store", "x-robots-tag": "noindex" };

/** The cookie holding a signed-out reader's random token, sent only to story pages. */
function readerCookie(): Cookie {
	return createCookie("story-reader", {
		path: "/stories",
		maxAge: COOKIE_TTL_SECONDS,
		httpOnly: true,
		sameSite: "Lax",
		secure: getEnv("IS_PROD"),
		secrets: [getEnv("COOKIE_SESSION_SECRET")],
	});
}

/** The story and chapter the URL names, when readers can open it now. */
async function chapterOf(
	ctx: AppContext,
	url: { story?: string; chapter?: string },
): Promise<{ story: Story; chapter: Chapter } | null> {
	let params = await validate({ story: url.story, chapter: url.chapter }, ChapterParamsSchema);
	if (isFailure(params)) return null;
	let segment = chapterSegment(params.data.chapter);
	if (segment === null) return null;
	let now = new Date().toISOString();
	let target = await commentTarget(ctx.models, params.data.story, segment.number, now);
	if (target === null || target.chapter === null) return null;
	return { story: target.story, chapter: target.chapter };
}

/** Whether the request is the reading page's frame, which the runtime marks. */
function fromFrame(ctx: AppContext): boolean {
	return ctx.request.headers.get("x-remix-frame") === "true";
}

/** A 303 to the button's place on the reading page. */
function toChapter(story: Story, chapter: Chapter, headers?: HeadersInit): Response {
	return redirect(`${chapterHref(story.slug, chapter)}#${KUDOS_ID}`, {
		status: redirect.Status.SeeOther,
		headers,
	});
}

/** The button with the chapter's count, pressed when the reader's kudos are in it. */
async function renderKudos(
	ctx: AppContext,
	where: { story: Story; chapter: Chapter },
	given: number,
	limited: boolean,
	headers: Headers = new Headers(),
): Promise<Response> {
	let { story, chapter } = where;
	let count = await ctx.models.storyKudos.onChapter(chapter.id);
	for (let [name, value] of Object.entries(KUDOS_HEADERS)) headers.set(name, value);
	let action = routes.chapterKudos.action.href({
		story: story.slug,
		chapter: `${chapter.number}-${chapter.slug}`,
	});
	return ctx.render(ChapterKudosView, { action, count, given, limited }, { headers });
}

export default createController(routes.chapterKudos, {
	actions: {
		/** The button for the reader asking; opened on its own, it leads to the chapter. */
		async index(ctx) {
			let where = await chapterOf(ctx, ctx.params);
			if (where === null) return storyNotFound(ctx);
			if (!fromFrame(ctx)) return toChapter(where.story, where.chapter);
			let reader: KudosReader = {
				userId: getAuthUser()?.id ?? null,
				token: await readerCookie().parse(ctx.request.headers.get("cookie")),
			};
			let hashes = await voterHashes(getEnv("COOKIE_SESSION_SECRET"), where.chapter.id, reader);
			let given = await kudosGiven(ctx.models, where.chapter.id, hashes);
			return renderKudos(ctx, where, given, false);
		},

		/**
		 * Gives the chapter kudos or takes them back, as the form says, so a repeated send lands on
		 * the same answer. A frame gets the button back; a plain form post returns to the chapter.
		 */
		async action(ctx) {
			let where = await chapterOf(ctx, ctx.params);
			if (where === null) return storyNotFound(ctx);
			let form = await validate(ctx.get(FormData) ?? new FormData(), KudosSchema);
			if (isFailure(form)) return new Response("Invalid kudos", { status: 422 });

			let secret = getEnv("COOKIE_SESSION_SECRET");
			let cookie = readerCookie();
			let reader: KudosReader = {
				userId: getAuthUser()?.id ?? null,
				token: await cookie.parse(ctx.request.headers.get("cookie")),
			};
			let headers = new Headers();
			let give = form.data.kudos === "give";
			if (give && reader.userId === null && reader.token === null) {
				reader.token = randomToken();
				headers.set("set-cookie", await cookie.serialize(reader.token));
			}

			let hashes = await voterHashes(secret, where.chapter.id, reader);
			let given = 0;
			if (give) {
				let network = ctx.ip?.network({ v4: 32, v6: 64 }).toString() ?? "unknown";
				let total = form.data.total ?? 1;
				let kudos = { chapterId: where.chapter.id, hashes, network, total };
				given = await giveKudos(ctx.models, kudos, secret, new Date());
			} else {
				await ctx.models.storyKudos.takeBack(where.chapter.id, hashes);
			}
			let limited = give && given === 0;
			ctx.log.set({ kudos: { outcome: limited ? "limited" : form.data.kudos, given } });
			if (!fromFrame(ctx)) return toChapter(where.story, where.chapter, headers);
			return renderKudos(ctx, where, given, limited, headers);
		},
	},
});
