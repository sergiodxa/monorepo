/**
 * Centers a page's primary form in a readable-width column instead of stretching
 * across the full content area next to the sidebar, so the width isn't repeated as
 * a literal across every create/edit controller.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SizeValue } from "@sdxc/u/tokens";
import type { Handle, RemixNode } from "remix/component";

import { media } from "@sdxc/u/responsive";
import { is, maxIs, mi, pi } from "@sdxc/u/size";

import { CARD_BLEED, CARD_BLEED_FROM } from "~/resources/components/settings-section";

/** Column width used when a page doesn't ask for a wider one. */
const DEFAULT_MAX_WIDTH: SizeValue = "640px";

namespace FormPage {
	export interface Props {
		children: RemixNode;
		/** Widest the column is allowed to grow. Defaults to {@link DEFAULT_MAX_WIDTH}. */
		maxWidth?: SizeValue;
	}
}

/**
 * Wraps `children` in a capped-width column, centered within the page's content area, with the
 * room its cards reach into on either side.
 */
export default function FormPage(handle: Handle<FormPage.Props>) {
	return () => (
		<div mix={[media(CARD_BLEED_FROM, pi(CARD_BLEED))]}>
			<div mix={[is("full"), maxIs(handle.props.maxWidth ?? DEFAULT_MAX_WIDTH), mi("auto")]}>
				{handle.props.children}
			</div>
		</div>
	);
}
