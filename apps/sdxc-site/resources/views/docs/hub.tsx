/**
 * The documentation hub, which routes a reader by intent: search, the guides to start on, then
 * every topic with its size.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { DocsHub } from "@sdxc/ui/docs";

import type { HubCard } from "~/resources/components/hub-cards";

import HubCards from "~/resources/components/hub-cards";
import HubHeader from "~/resources/views/docs/hub/header";

namespace DocsHubView {
	export interface Props {
		description: string;
		appleKeyboard: boolean;
		/** The first section's guides, which a newcomer reads in order. */
		start: HubCard[];
		/** Every other section, entered at its first guide. */
		sections: HubCard[];
	}
}

/** The hub: its header, where to start, then every topic. */
export default function DocsHubView(handle: Handle<DocsHubView.Props>) {
	return () => {
		let { appleKeyboard, description, sections, start } = handle.props;

		return (
			<DocsHub>
				<HubHeader description={description} appleKeyboard={appleKeyboard} />
				<HubCards kind="start" title="Start here" cards={start} />
				<HubCards kind="sections" title="Browse by topic" cards={sections} />
			</DocsHub>
		);
	};
}
