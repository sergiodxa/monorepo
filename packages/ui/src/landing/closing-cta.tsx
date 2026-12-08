/**
 * Closing call-to-action band: an inverse or tinted, centered section around a
 * {@link LandingHeader} whose title, lead and actions the caller writes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";

import { raw } from "@sdxc/u/general";
import { vstack } from "@sdxc/u/layout";

import { LandingSection } from "./landing-section.js";

/** Prop types for {@link ClosingCta}. */
export namespace ClosingCta {
	/**
	 * Band fill forwarded to {@link LandingSection}. Prefer `"inverse"` or `"tinted"` so the
	 * close reads as a distinct final statement.
	 */
	export type Tone = LandingSection.Tone;

	/** Every {@link LandingSection} prop besides its alignment. */
	export interface Props extends Omit<
		LandingSection.Props,
		"align" | "children" | "parts" | "tone"
	> {
		/** @default "inverse" */
		tone?: Tone;
		/** A centered {@link LandingHeader}, usually closing on `LandingHeader.Actions`. */
		children: RemixNode;
	}
}

/**
 * Renders a centered closing band. Its {@link LandingHeader} sits flush on whatever
 * follows it, 2rem apart.
 *
 * @param handle Runtime handle carrying the band's props.
 * @returns The render function producing the band.
 * @example
 * <ClosingCta>
 * 	<LandingHeader layout="center">
 * 		<LandingHeader.Title>{t("close.title")}</LandingHeader.Title>
 * 		<LandingHeader.Description>{t("close.lead")}</LandingHeader.Description>
 * 		<LandingHeader.Actions><Button size="lg">{t("close.cta")}</Button></LandingHeader.Actions>
 * 	</LandingHeader>
 * </ClosingCta>
 */
export function ClosingCta(handle: Handle<ClosingCta.Props>) {
	return () => {
		let { children, spacing = "cta", tone = "inverse", ...rest } = handle.props;

		return (
			<LandingSection
				data-slot="closing-cta"
				{...rest}
				tone={tone}
				spacing={spacing}
				align="center"
			>
				<div mix={[vstack({ gap: 8, align: "center" }), raw({ "--ui-landing-header-end": "0" })]}>
					{children}
				</div>
			</LandingSection>
		);
	};
}
