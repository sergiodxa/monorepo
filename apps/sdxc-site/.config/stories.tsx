/**
 * How this site's stories look: the stylesheets every page loads, in cascade order, and the
 * site's own document around a story that is a part of a page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { is, p } from "@sdxc/u/size";
import { css } from "remix/component";

import { StoryPage } from "~/app/test/stories";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";
import "~/resources/css/marketing.css";
import "@sdxc/highlight/styles.css";

/**
 * Puts a story on the page background, with room for its focus rings and space between the
 * samples of one story. A page story renders `StoryPage` itself and fills its window.
 */
export default function StoriesLayout(handle: Handle<{ children: RemixNode }>) {
	return () => (
		<StoryPage siteFooter={false}>
			<div
				mix={[
					is("100%"),
					p(6),
					css({
						boxSizing: "border-box",
						"&:has(> * + *)": { display: "flex", flexDirection: "column", gap: "2rem" },
					}),
				]}
			>
				{handle.props.children}
			</div>
		</StoryPage>
	);
}
