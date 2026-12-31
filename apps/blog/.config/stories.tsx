/**
 * How the blog's stories look: the stylesheets every page loads, in the cascade order of the
 * app's document, and the ground, face and width of a reading page around a story that is a part
 * of one. A page view brings its whole document, so it is shown as it is.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { bg, colorScheme, fg } from "@sdxc/u/color";
import { gap, grid, gridTemplate } from "@sdxc/u/layout";
import { m, maxIs, minBs, p } from "@sdxc/u/size";
import { font } from "@sdxc/u/typography";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";
import "@sdxc/highlight/styles.css";
import "~/resources/css/highlight.css";
import "~/resources/css/encore.css";
import "~/resources/css/wakaba.css";
import "~/resources/css/malfoid.css";
import "~/resources/css/malfoid-puzzle.css";
import "~/resources/css/stories.css";
import "~/resources/css/stories-downloads.css";
import "~/resources/css/story-comments.css";

/** The blog's own ground and reading face around a story that is a part of a page. */
export default function StoriesLayout(handle: Handle<{ children: RemixNode }>) {
	return () => (
		<html lang="en" class="system" mix={[colorScheme("light dark")]}>
			<head>
				<meta charSet="utf-8" />
				<meta name="viewport" content="width=device-width, initial-scale=1" />
			</head>
			<body mix={[m(0), minBs("100vh"), font("serif"), fg("neutral.emphasis"), bg("neutral.tint")]}>
				<div
					mix={[maxIs("85ch"), p(6), grid(), gridTemplate({ columns: "minmax(0, 1fr)" }), gap(6)]}
				>
					{handle.props.children}
				</div>
			</body>
		</html>
	);
}
