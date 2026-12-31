/**
 * What stories of large components share: a page without the margin the layout puts around a
 * small one, and pictures drawn in place, so no story waits on the network.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";

/** Fills the window from edge to edge, for a component that is a whole page or a band of one. */
export function StoryPage(handle: Handle<{ children: RemixNode }>) {
	return () => <div data-story-page="">{handle.props.children}</div>;
}

/**
 * A soft landscape standing for a photo, as a `data:` address.
 *
 * @param hue - Its color, from 0 to 360, so neighbors tell apart
 * @param width - Its natural width, which with `height` sets the shape
 * @param height - Its natural height
 */
export function storyPhoto(hue: number, width = 1200, height = 800): string {
	let sun = Math.min(width, height) / 9;
	return `data:image/svg+xml,${encodeURIComponent(
		`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">` +
			`<rect width="100%" height="100%" fill="hsl(${hue} 45% 78%)"/>` +
			`<circle cx="${width * 0.7}" cy="${height * 0.32}" r="${sun}" fill="hsl(${hue + 40} 80% 90%)"/>` +
			`<path d="M0 ${height * 0.7}L${width * 0.3} ${height * 0.42}L${width * 0.62} ${height * 0.75}L${width * 0.8} ${height * 0.6}L${width} ${height * 0.78}V${height}H0Z" fill="hsl(${hue} 32% 52%)"/>` +
			`<path d="M0 ${height * 0.85}L${width * 0.5} ${height * 0.68}L${width} ${height * 0.9}V${height}H0Z" fill="hsl(${hue} 34% 34%)"/></svg>`,
	)}`;
}
