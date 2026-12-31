/**
 * Tells whether a picture the server put in the page already failed. The browser asks for it
 * before the page wakes up, so its `error` event is often over by the time a component could
 * listen for it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Whether `image` finished loading with nothing to show. */
export function hasFailedToLoad(image: HTMLImageElement): boolean {
	return image.complete && image.naturalWidth === 0;
}
