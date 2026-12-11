/**
 * Shopify's URL filters: theme assets and uploaded files under configurable base URLs,
 * image sizes, and the `url_escape` family. Each returns a plain string, printed as a
 * value, so a template places it in an attribute and the renderer escapes it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Liquid } from "../../index.js";

import { lookup, toText } from "../../lib/values.js";

/** Joins a base URL and a path with exactly one slash between them. */
function join(base: string, path: string): string {
	let end = base.length;
	while (end > 0 && base[end - 1] === "/") end--;
	let start = 0;
	while (start < path.length && path[start] === "/") start++;
	return `${base.slice(0, end)}/${path.slice(start)}`;
}

/**
 * Reads an image's URL: a string as is, or an image object's `src`, then `url`, then a
 * product's `featured_image`, so `product | img_url` works as in Shopify.
 */
export function imageSource(input: unknown): string {
	if (typeof input === "string") return input;
	if (input === null || input === undefined || typeof input !== "object") return toText(input);
	let src = lookup(input, "src") ?? lookup(input, "url");
	if (src !== undefined && src !== null) return toText(src);
	let featured = lookup(input, "featured_image");
	return featured === undefined || featured === null ? "" : imageSource(featured);
}

/**
 * Inserts Shopify's size suffix before a URL's extension: `photo.jpg` with `100x100`,
 * `crop: "center"` and `scale: 2` becomes `photo_100x100_crop_center@2x.jpg`. A size
 * of `original` or `master`, or none, leaves the URL alone.
 */
function sized(url: string, size: unknown, keywords: Record<string, unknown>): string {
	let name = toText(size);
	if (!name || name === "original" || name === "master") return url;
	let suffix = `_${name}`;
	if (keywords.crop !== undefined) suffix += `_crop_${toText(keywords.crop)}`;
	if (keywords.scale !== undefined) suffix += `@${toText(keywords.scale)}x`;
	let [path = "", query] = url.split(/\?(.*)/s);
	let match = /^(.*?)(\.[A-Za-z0-9]+)$/.exec(path);
	let resized = match ? `${match[1]}${suffix}${match[2]}` : `${path}${suffix}`;
	return query === undefined ? resized : `${resized}?${query}`;
}

/** Where the URL filters point. */
export interface UrlOptions {
	assetBaseUrl: string;
	fileBaseUrl: string;
}

/** The URL filters by name. */
export function urlFilters({
	assetBaseUrl,
	fileBaseUrl,
}: UrlOptions): Record<string, Liquid.Filter> {
	return {
		asset_url: (input) => join(assetBaseUrl, toText(input)),
		asset_img_url: (input, [size], keywords) =>
			sized(join(assetBaseUrl, toText(input)), size, keywords),
		file_url: (input) => join(fileBaseUrl, toText(input)),
		file_img_url: (input, [size], keywords) =>
			sized(join(fileBaseUrl, toText(input)), size, keywords),
		img_url: (input, [size], keywords) => sized(imageSource(input), size, keywords),
		image_url: (input, _args, keywords) => {
			let url = imageSource(input);
			let params = new URLSearchParams();
			for (let key of ["width", "height", "crop", "format", "pad_color"]) {
				if (keywords[key] !== undefined && keywords[key] !== null) {
					params.set(key, toText(keywords[key]));
				}
			}
			let query = params.toString();
			if (!query) return url;
			return `${url}${url.includes("?") ? "&" : "?"}${query}`;
		},
		url_escape: (input) => encodeURI(toText(input)),
		url_param_escape: (input) => encodeURI(toText(input)).replace(/&/g, "%26"),
	};
}
