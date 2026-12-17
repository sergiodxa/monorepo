/**
 * Clears the copies of a picture or logo that Cloudflare keeps near its visitors, so a change
 * shows up at an address that stays the same. Call it after the change is stored.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CacheTag } from "@sdxc/workers-cache";

import { currentLog } from "@sdxc/logger";
import { isFailure } from "@sdxc/result";
import { purge } from "@sdxc/workers-cache";
import { cache } from "cloudflare:workers";

import { IMAGE_TAGS } from "~/app/initializers/cache";

/**
 * Forgets a person's picture. Their username and display name count too: one is in the address,
 * and the other decides the letter on a default picture.
 */
export async function forgetPicture(subjectId: string): Promise<void> {
	await forget(IMAGE_TAGS.picture(subjectId));
}

/** Forgets an app's logo. */
export async function forgetLogo(clientId: string): Promise<void> {
	await forget(IMAGE_TAGS.logo(clientId));
}

/** A purge that fails is only logged, since the copy expires on its own and the change is saved. */
async function forget(tag: CacheTag): Promise<void> {
	let purged = await purge(cache, { tags: [tag] });
	if (isFailure(purged)) {
		currentLog()?.warn("image.cache.purge_failed", { tag, error: purged.error.message });
	}
}
