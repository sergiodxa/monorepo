/**
 * The types a story file and an app's `.config/stories.tsx` are written against. The package's
 * work happens in its `sdxc-stories` command, so importing these with `import type` leaves
 * nothing of it in an app.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "@remix-run/component";

/**
 * What a `*.stories.tsx` file default-exports: each key names a state of a view, and each
 * function returns the view in that state. The first one is what the file opens on.
 *
 * @example export default { empty: () => <List items={[]} /> } satisfies Stories;
 */
export type Stories = Readonly<Record<string, () => RemixNode>>;

/**
 * What a `*.stories.tsx` file may export as `frames`: the content of each `<Frame>` its stories
 * show, by the path of the frame's `src`. A function gets the whole address, so it can answer
 * by its query, also when an island reloads the frame.
 *
 * @example export const frames = { "/activity": () => <Activity items={[]} /> } satisfies StoryFrames;
 */
export type StoryFrames = Readonly<Record<string, (url: URL) => RemixNode>>;

/**
 * What a `*.stories.tsx` file may export as `skipDiff`: `true` for all of its stories, or the names
 * of those that draw something else every time, which `sdxc-stories diff` leaves out.
 *
 * @example export const skipDiff = ["liveMap"] satisfies SkipDiff;
 */
export type SkipDiff = true | readonly string[];

/** What `.config/stories.tsx` may export as `config`. */
export interface StoriesConfig {
	/**
	 * The widths the browsing UI offers, in CSS pixels by name, before full width.
	 *
	 * @default { xs: 390, sm: 640, md: 768, lg: 1024, xl: 1280 }
	 */
	viewports?: Readonly<Record<string, number>>;
	/**
	 * Folder of static files, from the app's root.
	 *
	 * @default "./public"
	 */
	public?: string;
}
