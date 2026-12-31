/**
 * What the stories about the author show: the about page and the press kit as the site publishes
 * them, with pictures that need no request, and an invitation as an organizer filled it in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AboutPage } from "~/app/services/about-page";
import type { PageLocale } from "~/app/services/page-locale";
import type { PressKit } from "~/app/services/press-kit";
import type { Invitation } from "~/resources/views/press/invitation";

import { aboutPageFor } from "~/app/services/about-page";
import { pressKitFor } from "~/app/services/press-kit";
import { STORY_PICTURE } from "~/app/test/stories";

/** The about page in one language, with a portrait that needs no request. */
export function aboutPage(locale: PageLocale): AboutPage {
	let page = aboutPageFor(locale);
	return { ...page, portrait: { ...page.portrait, src: STORY_PICTURE } };
}

/** The press kit in one language, with an avatar that needs no request. */
export function pressKit(locale: PageLocale): PressKit {
	let kit = pressKitFor(locale);
	let photos = kit.photos.map((photo) =>
		photo.src.startsWith("/.well-known/") ? { ...photo, src: STORY_PICTURE } : photo,
	);
	return { ...kit, photos };
}

/** An invitation as an organizer filled it in. */
export const INVITATION: Invitation.Values = {
	name: "Ada Lovelace",
	email: "ada@example.com",
	kind: "conference",
	event: "Example Conf, Montevideo",
	message: "We would love a talk about building without a framework, 25 minutes, in Spanish.",
};
