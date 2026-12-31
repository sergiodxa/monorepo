/**
 * A marketing page, written as one Markdown file whose tags are the bands it is made of. The
 * home, philosophy, sponsors, MCP and policy pages are all drawn by it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { toRemix } from "@sdxc/markdown/remix";
import { vstack } from "@sdxc/u/layout";
import { is } from "@sdxc/u/size";

namespace MarketingView {
	export interface Props {
		/** The page's Markdown, parsed. */
		document: Parameters<typeof toRemix>[0];
		/** The component each of the page's tags draws. */
		components: NonNullable<Parameters<typeof toRemix>[1]>["components"];
		/** Bands that follow the written page. */
		children?: RemixNode;
	}
}

/** Draws each top-level tag of the document as a band, one under the other. */
export default function MarketingView(handle: Handle<MarketingView.Props>) {
	return () => {
		let { children, components, document } = handle.props;

		return (
			<main mix={[vstack({ align: "center" }), is("100%")]}>
				{toRemix(document, { components })}
				{children}
			</main>
		);
	};
}
