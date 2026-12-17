/**
 * The names Cloudflare's cache keeps this server's images under. The route that serves an image
 * and the write that replaces it both read them here, so clearing one always reaches its copies.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createTags } from "@sdxc/workers-cache";

/** One tag per owner, whatever username or version the address carried. */
export const IMAGE_TAGS = createTags({
	picture: (subjectId: string) => `picture:${subjectId}`,
	logo: (clientId: string) => `logo:${clientId}`,
});
