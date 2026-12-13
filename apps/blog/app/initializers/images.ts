/**
 * The image formats the blog reads its own artwork in: PNG and WebP, the formats `public/`
 * serves, each file routed to its codec by its first bytes. Built here once, so every reader
 * decodes through the same set.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Images } from "@sdxc/image";
import { png } from "@sdxc/png";
import { webp } from "@sdxc/webp";

/** Decodes a PNG or WebP by its signature; any other file fails with `"format"`. */
export const images = new Images([png, webp]);
