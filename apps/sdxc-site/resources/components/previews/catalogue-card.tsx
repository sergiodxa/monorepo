/**
 * Live preview for `CatalogueCard`: a book's typed card on ruled stock, the call number and
 * shelf on the top line, the author filed surname first, the facts indented beneath and a
 * note in the owner's hand.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { HeadingScope } from "@sdxc/ui";
import { CatalogueCard } from "@sdxc/ui/personal/catalogue-card";

/** The source the page shows, matching the markup below. */
const CODE = `import { CatalogueCard } from "@sdxc/ui/personal";

<CatalogueCard>
	<CatalogueCard.Call>
		<span>FEN 26·312</span>
		<span>Winter shelf</span>
	</CatalogueCard.Call>
	<CatalogueCard.Heading>FENWICK, Ada.</CatalogueCard.Heading>
	<CatalogueCard.Body>The Weather in the House. 2026. 312 pp.</CatalogueCard.Body>
	<CatalogueCard.Note>
		Read it a chapter a night, the way it asks to be read.
	</CatalogueCard.Note>
</CatalogueCard>`;

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[raw({ inlineSize: "100%", maxInlineSize: "34rem", paddingBlock: "1.5rem" })]}>
			<HeadingScope level={3}>
				<CatalogueCard>
					<CatalogueCard.Call>
						<span>FEN 26·312</span>
						<span>Winter shelf</span>
					</CatalogueCard.Call>
					<CatalogueCard.Heading>FENWICK, Ada.</CatalogueCard.Heading>
					<CatalogueCard.Body>The Weather in the House. 2026. 312 pp.</CatalogueCard.Body>
					<CatalogueCard.Note>
						Read it a chapter a night, the way it asks to be read.
					</CatalogueCard.Note>
				</CatalogueCard>
			</HeadingScope>
		</div>
	),
};
