/**
 * The top of the documentation hub: what the guides are, and a field that opens the site's search
 * before the reader browses anything.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { SearchIcon } from "@sdxc/icons";
import { bg, border, fg, outline } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { hstack } from "@sdxc/u/layout";
import { motionSafe } from "@sdxc/u/responsive";
import { hover, when } from "@sdxc/u/state";
import { text } from "@sdxc/u/typography";
import { Keyboard } from "@sdxc/ui";
import { DocsHub } from "@sdxc/ui/docs";
import { keyComboGlyphs } from "@sdxc/ui/utils";

import { SEARCH_TRIGGER_ATTRIBUTE } from "~/resources/components/search-trigger";
import routes from "~/routes/web";

/**
 * A field-shaped link to `/search` carrying the header trigger's attribute, so a click opens
 * the site's ⌘K dialog once the page's script runs and lands on the search page before then.
 */
function HubSearch(handle: Handle<{ appleKeyboard: boolean }>) {
	return () => (
		<a
			href={routes.search.href()}
			{...{ [SEARCH_TRIGGER_ATTRIBUTE]: "" }}
			aria-keyshortcuts="Meta+K Control+K /"
			mix={[
				hstack({ gap: 3, align: "center" }),
				raw({ minBlockSize: "3rem", padding: "0.625rem 1rem", textDecoration: "none" }),
				rounded("lg"),
				border({ color: "neutral.border", width: 1, style: "solid" }),
				bg("neutral.bg"),
				text("base"),
				fg("neutral.muted"),
				hover(border("brand.border")),
				when("&:focus-visible", outline({ color: "brand.ring", offset: 2 })),
				motionSafe(raw({ transition: "border-color 150ms cubic-bezier(0, 0, 0.2, 1)" })),
			]}
		>
			<SearchIcon size={18} aria-hidden="true" />
			<span mix={[raw({ flex: "1 1 auto" })]}>Search guides and packages</span>
			<Keyboard>
				{keyComboGlyphs("mod+k", handle.props.appleKeyboard).join(
					handle.props.appleKeyboard ? "" : " ",
				)}
			</Keyboard>
		</a>
	);
}

namespace HubHeader {
	export interface Props {
		description: string;
		/** Whether the reader's keyboard has a ⌘ key, which the search field's shortcut names. */
		appleKeyboard: boolean;
	}
}

/** The hub's title and what the documentation covers, with the field that opens search. */
export default function HubHeader(handle: Handle<HubHeader.Props>) {
	return () => {
		let { appleKeyboard, description } = handle.props;

		return (
			<DocsHub.Header>
				<DocsHub.Intro>
					<DocsHub.Eyebrow>Guides</DocsHub.Eyebrow>
					<DocsHub.Title>Documentation</DocsHub.Title>
					<DocsHub.Lead>{description}</DocsHub.Lead>
				</DocsHub.Intro>
				<DocsHub.Search>
					<HubSearch appleKeyboard={appleKeyboard} />
				</DocsHub.Search>
			</DocsHub.Header>
		);
	};
}
