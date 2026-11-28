/**
 * Live preview for `LinkHost`: one bookmark's address shown plain, as a reader meets it in a
 * meta row, and as a chip beside a title, each reading the host without `www.` and an arrow
 * out, plus a host link whose text says "Visit".
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { LinkHost } from "@sdxc/ui/blog/link-host";

/** The source the page shows, matching the markup below. */
const CODE = `import { LinkHost } from "@sdxc/ui/blog";

<LinkHost href="https://www.example.com/notes/on-caching" />
<LinkHost href="https://docs.example.org/guide" variant="chip" />
<LinkHost href="https://www.example.com/notes/on-caching">Visit example.com</LinkHost>`;

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div
			mix={[
				raw({
					display: "flex",
					flexWrap: "wrap",
					alignItems: "center",
					gap: "1.5rem",
					paddingBlock: "1.5rem",
				}),
			]}
		>
			<LinkHost href="https://www.example.com/notes/on-caching" />
			<LinkHost href="https://docs.example.org/guide" variant="chip" />
			<LinkHost href="https://www.example.com/notes/on-caching">Visit example.com</LinkHost>
		</div>
	),
};
