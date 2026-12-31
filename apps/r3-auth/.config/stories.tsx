/**
 * How this app's stories look: the stylesheets every page loads, in cascade order, and the
 * app's own document around a story that is a part of a page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { maxIs, p } from "@sdxc/u/size";
import { HeadingScope } from "@sdxc/ui";
import { css } from "remix/component";

import { STORY_ASSETS } from "~/app/test/stories";
import { PAGE_MEASURE } from "~/resources/layouts/area";
import DocumentLayout from "~/resources/layouts/document";

import "@sdxc/ui/reset.css";
import "@sdxc/ui/theme.css";

/**
 * Puts a story on the page background, with room for its focus rings and the width, spacing and
 * heading level a page's content has. A lone component keeps its own size.
 */
export default function StoriesLayout(handle: Handle<{ children: RemixNode }>) {
	return () => (
		<DocumentLayout assets={STORY_ASSETS}>
			<HeadingScope level={2}>
				<div mix={p(6)}>
					<div
						mix={[
							maxIs(PAGE_MEASURE),
							css({
								"&:has(> * + *)": { display: "flex", flexDirection: "column", gap: "2rem" },
							}),
						]}
					>
						{handle.props.children}
					</div>
				</div>
			</HeadingScope>
		</DocumentLayout>
	);
}
