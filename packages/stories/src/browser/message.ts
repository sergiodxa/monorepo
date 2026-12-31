/**
 * What a story tells the browsing UI around it: a link, form or script tried to leave the
 * story, and where it would have gone. Both sides of the iframe import this one shape.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Marks this package's messages among any others posted to the window. */
const MESSAGE_TYPE = "sdxc-stories:stopped-navigation";

/** A navigation the story page stopped. */
export interface StoppedNavigation {
	method: "GET" | "POST";
	/**
	 * The path and query on this server's origin, or the whole URL of another site. A form with
	 * no `action` goes to the page's own address, which is the app's to know: only its query, or
	 * an empty string.
	 */
	url: string;
	/** What the form would have sent, in order; a file is given by its name. */
	fields: Array<[name: string, value: string]>;
}

/** Posts `navigation` to the page around this one. */
export function reportNavigation(navigation: StoppedNavigation): void {
	window.parent.postMessage({ type: MESSAGE_TYPE, navigation }, window.location.origin);
}

/** The navigation in `event`, or `undefined` when a page of another origin or kind sent it. */
export function readNavigation(event: MessageEvent): StoppedNavigation | undefined {
	if (event.origin !== window.location.origin) return undefined;
	if (event.data?.type !== MESSAGE_TYPE) return undefined;
	return event.data.navigation;
}
