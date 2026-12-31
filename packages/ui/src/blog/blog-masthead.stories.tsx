/**
 * A blog's name over a drawn band, and the name and its line alone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { FeatherIcon } from "@sdxc/icons";
import { raw } from "@sdxc/u/general";
import { is, maxIs } from "@sdxc/u/size";

import { BlogMasthead } from "./blog-masthead.js";

export default {
	withArt: () => (
		<BlogMasthead mix={[is("full"), maxIs("48rem")]}>
			<BlogMasthead.Mark>
				<FeatherIcon aria-hidden="true" />
			</BlogMasthead.Mark>
			<BlogMasthead.Title>
				<BlogMasthead.TitleLink href="/">Field Notes</BlogMasthead.TitleLink>
			</BlogMasthead.Title>
			<BlogMasthead.Tagline>Small fixes for small services, written down.</BlogMasthead.Tagline>
			<BlogMasthead.Art
				aria-hidden="true"
				mix={raw({
					blockSize: "clamp(5rem, 3rem + 8vw, 8.5rem)",
					backgroundImage: [
						"radial-gradient(120% 90% at 20% 110%, var(--ui-color-brand-500) 0 45%, transparent 46%)",
						"radial-gradient(110% 80% at 75% 120%, var(--ui-color-brand-700) 0 50%, transparent 51%)",
						"radial-gradient(circle at 70% 35%, var(--ui-color-brand-200) 0 1.75rem, transparent 1.85rem)",
						"linear-gradient(180deg, var(--ui-color-brand-50), var(--ui-color-brand-100))",
					].join(", "),
				})}
			/>
		</BlogMasthead>
	),
	nameAndTagline: () => (
		<BlogMasthead mix={[is("full"), maxIs("48rem")]}>
			<BlogMasthead.Title>
				<BlogMasthead.TitleLink href="/">Notes from a Small Bakery</BlogMasthead.TitleLink>
			</BlogMasthead.Title>
			<BlogMasthead.Tagline>
				Flour, water, salt and the hours between them, from a kitchen that opens at five.
			</BlogMasthead.Tagline>
		</BlogMasthead>
	),
} satisfies Stories;
