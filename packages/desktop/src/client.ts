/**
 * The browser side of navigation inside the app: a frame resolver that turns the bridge's
 * final-page header into the redirect Remix expects, and client navigation for links and
 * forms, which WebKit leaves to document loads on the app's scheme.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ResolveFrame, ResolveFrameOptions } from "remix/component";

import { recordRedirect } from "./navigation.js";

export type { DesktopNavigation, NavigateOptions, NavigationRuntime } from "./navigation.js";

export { navigate, startNavigation } from "./navigation.js";

/** The header the bridge sets on a response it reached by following redirects. */
export const LOCATION_HEADER = "X-Desktop-Location";

/** A request body and the content type it is sent with. */
interface EncodedBody {
	body?: FormData | URLSearchParams | Blob;
	encType?: string;
}

/**
 * Fetches frame content the way Remix's own resolver does, and marks a response the
 * bridge reached through redirects as redirected to its final URL, so a client
 * navigation that posts a form lands on, and shows, the page the action redirected to.
 *
 * @example run({ loadModule, resolveFrame });
 */
export const resolveFrame: ResolveFrame = async (src, options) => {
	let { body, encType } = encodeBody(options);
	let headers = new Headers({ Accept: "text/html", "X-Remix-Frame": "true" });
	if (options?.target != null) headers.set("X-Remix-Target", options.target);
	if (encType) headers.set("Content-Type", encType);
	let response = await fetch(src, {
		body,
		method: options?.method,
		signal: options?.signal,
		headers,
		mode: "same-origin",
	});
	let isHtml = response.headers.get("Content-Type")?.toLowerCase().includes("text/html");
	if (response.status >= 500 || (response.status >= 300 && !isHtml)) {
		throw new Error(`Failed to resolve frame: ${response.status} ${response.statusText}`.trimEnd());
	}
	let location = response.headers.get(LOCATION_HEADER);
	if (location === null) return response;
	let url = new URL(location, response.url || new URL(src, document.baseURI)).href;
	Object.defineProperty(response, "redirected", { value: true });
	Object.defineProperty(response, "url", { value: url });
	recordRedirect(options?.signal, url);
	return response;
};

/**
 * Encodes submitted form values as the form's `enctype` asks: multipart as `FormData`,
 * `text/plain` as CRLF-separated lines, anything else URL-encoded. GET and HEAD send none.
 */
function encodeBody(options: ResolveFrameOptions | undefined): EncodedBody {
	let formData = options?.formData;
	if (!formData) return {};
	if (["get", "head"].includes((options?.method ?? "get").toLowerCase())) return {};
	let encType = options?.encType?.toLowerCase();
	if (encType === "multipart/form-data") return { body: formData };
	if (encType === "text/plain") {
		let text = "";
		for (let [name, value] of formData) {
			text += `${lineBreaks(name)}=${lineBreaks(typeof value === "string" ? value : value.name)}\r\n`;
		}
		return { body: new Blob([text], { type: "text/plain" }), encType: "text/plain" };
	}
	let body = new URLSearchParams();
	for (let [name, value] of formData) {
		body.append(lineBreaks(name), lineBreaks(typeof value === "string" ? value : value.name));
	}
	return { body, encType: "application/x-www-form-urlencoded" };
}

function lineBreaks(value: string): string {
	return value.replaceAll(/\r\n|\r|\n/g, "\r\n");
}
