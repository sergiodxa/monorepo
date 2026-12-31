/**
 * Two headings of a guide that link to themselves; the # shows under the pointer, on focus, and
 * always on a touch screen.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { AnchorHeading } from "./anchor-heading.js";
import { Typeset } from "./typeset.js";

export default {
	guideSections: () => (
		<Typeset preset="docs">
			<AnchorHeading id="install" linkLabel="Link to Install">
				Install
			</AnchorHeading>
			<p>Add the package to your Worker, then import the components a page needs.</p>
			<AnchorHeading id="configure" level={3} linkLabel="Link to Configure">
				Configure
			</AnchorHeading>
			<p>Set the scroll margin to your sticky header's height so a jump clears it.</p>
		</Typeset>
	),
} satisfies Stories;
