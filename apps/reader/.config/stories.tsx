/**
 * How this app's stories look: the stylesheets every page loads, in cascade order, and the page
 * background around a story that is a part of a page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { raw } from "@sdxc/u/general";
import { p } from "@sdxc/u/size";

import { StoryPage } from "~/app/test/stories";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

/**
 * Puts a part of a page on the page background, with room for its focus rings. The box answers
 * to the name the app's own content area has, so a part that measures it lays out the same.
 */
export default function StoriesLayout(handle: Handle<{ children: RemixNode }>) {
	return () => (
		<StoryPage>
			<main mix={p(6)}>
				<div
					mix={raw({
						containerName: "ui-app-content",
						containerType: "inline-size",
						"& > * + *": { marginBlockStart: "2rem" },
					})}
				>
					{handle.props.children}
				</div>
			</main>
		</StoryPage>
	);
}
