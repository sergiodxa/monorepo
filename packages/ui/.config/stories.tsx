/**
 * How this package's stories look: the reset and theme stylesheets in cascade order, a plain
 * palette, and a page whose tokens follow the color scheme the story is shown in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";
import type { StoriesConfig } from "@sdxc/stories";

import { css } from "@remix-run/component";
import { bg } from "@sdxc/u/color";

import "../src/reset.css";
import "../src/theme.css";

/** The test folder holds the short clip the video stories play, at `/reel.webm`. */
export const config = { public: "./src/test" } satisfies StoriesConfig;

/**
 * Hue and chroma of each ramp; the package leaves the palette to the app that uses it. The gray one
 * has no hue, so a color mixed with it keeps its own.
 */
const RAMPS = {
	neutral: { hue: "none", chroma: 0 },
	brand: { hue: 262, chroma: 0.19 },
	success: { hue: 150, chroma: 0.15 },
	warning: { hue: 75, chroma: 0.15 },
	danger: { hue: 25, chroma: 0.2 },
};

/** Lightness of each step, and the share of its ramp's chroma it takes. */
const STEPS = {
	50: [0.985, 0.08],
	100: [0.96, 0.2],
	200: [0.91, 0.4],
	300: [0.84, 0.65],
	400: [0.71, 0.9],
	500: [0.6, 1],
	600: [0.52, 1],
	700: [0.44, 0.9],
	800: [0.35, 0.7],
	900: [0.26, 0.5],
	950: [0.17, 0.35],
} as const;

/** Every `--ui-color-*` step the theme and the components read. */
const PALETTE = Object.fromEntries(
	Object.entries(RAMPS).flatMap(([name, { hue, chroma }]) =>
		Object.entries(STEPS).map(([step, [lightness, share]]) => [
			`--ui-color-${name}-${step}`,
			`oklch(${lightness} ${(chroma * share).toFixed(3)} ${hue})`,
		]),
	),
);

/** The theme reads its dark rules from `class="system"` on `<html>`, so the layout renders it. */
export default function StoriesLayout(handle: Handle<{ children: RemixNode }>) {
	return () => (
		<html
			lang="en"
			class="system"
			mix={[
				bg(),
				css({
					...PALETTE,
					colorScheme: "light dark",
					color: "light-dark(var(--ui-color-neutral-900), var(--ui-color-neutral-100))",
				}),
			]}
		>
			<head>
				<meta charSet="utf-8" />
				<meta name="viewport" content="width=device-width, initial-scale=1" />
			</head>
			<body mix={css({ padding: "24px", "&:has(> [data-story-page])": { padding: 0 } })}>
				{handle.props.children}
			</body>
		</html>
	);
}
