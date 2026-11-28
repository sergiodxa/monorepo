/**
 * Live preview for `BlogMasthead`: a blog's mark, title and tagline over a header band of
 * rolling hills drawn in gradients from the brand palette.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { FeatherIcon } from "@sdxc/icons";
import { raw } from "@sdxc/u/general";
import { BlogMasthead } from "@sdxc/ui/blog/blog-masthead";

/** The source the page shows, matching the markup below. */
const CODE = `<BlogMasthead>
	<BlogMasthead.Mark>
		<FeatherIcon aria-hidden="true" />
	</BlogMasthead.Mark>
	<BlogMasthead.Title>
		<BlogMasthead.TitleLink href="/">Field Notes</BlogMasthead.TitleLink>
	</BlogMasthead.Title>
	<BlogMasthead.Tagline>Small fixes for small services, written down.</BlogMasthead.Tagline>
	<BlogMasthead.Art aria-hidden="true" mix={hills()} />
</BlogMasthead>`;

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[raw({ inlineSize: "100%", maxInlineSize: "48rem", paddingBlock: "1.5rem" })]}>
			<BlogMasthead>
				<BlogMasthead.Mark>
					<FeatherIcon aria-hidden="true" />
				</BlogMasthead.Mark>
				<BlogMasthead.Title>
					<BlogMasthead.TitleLink href="#">Field Notes</BlogMasthead.TitleLink>
				</BlogMasthead.Title>
				<BlogMasthead.Tagline>Small fixes for small services, written down.</BlogMasthead.Tagline>
				<BlogMasthead.Art
					aria-hidden="true"
					mix={[
						raw({
							blockSize: "clamp(5rem, 3rem + 8vw, 8.5rem)",
							backgroundImage: [
								"radial-gradient(120% 90% at 20% 110%, var(--ui-color-brand-500) 0 45%, transparent 46%)",
								"radial-gradient(110% 80% at 75% 120%, var(--ui-color-brand-700) 0 50%, transparent 51%)",
								"radial-gradient(circle at 70% 35%, var(--ui-color-brand-200) 0 1.75rem, transparent 1.85rem)",
								"linear-gradient(180deg, var(--ui-color-brand-50), var(--ui-color-brand-100))",
							].join(", "),
						}),
					]}
				/>
			</BlogMasthead>
		</div>
	),
};
