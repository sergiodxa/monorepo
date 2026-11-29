/**
 * Live example for `LogoCloud layout="tiles"`: six adopter wordmarks, each on its own
 * tinted 3:2 tile, in even rows at every width.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { is } from "@sdxc/u/size";
import { LogoCloud } from "@sdxc/ui/landing";

import { Wordmark, WORDMARKS } from "~/resources/components/demo-media";

/** The source the page shows, matching the markup below. */
const CODE = `<LogoCloud layout="tiles">
	<LogoCloud.Label>Trusted by on-call teams at</LogoCloud.Label>
	<LogoCloud.Marks>{marks}</LogoCloud.Marks>
</LogoCloud>`;

/** What the preview registry reads: the title, the source to show, and the wall to draw. */
export default {
	title: "Tiles",
	code: CODE,
	viewports: true,
	render: () => (
		<LogoCloud layout="tiles" mix={[is("full")]}>
			<LogoCloud.Label>Trusted by on-call teams at</LogoCloud.Label>
			<LogoCloud.Marks>
				{[...WORDMARKS, WORDMARKS[0]!].map((mark, index) => (
					<Wordmark key={`${mark.name}-${index}`} name={mark.name} glyph={mark.glyph} />
				))}
			</LogoCloud.Marks>
		</LogoCloud>
	),
};
