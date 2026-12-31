/**
 * The body of a package's own page: where to start, what its site holds by kind, and the README's
 * sections other than the API.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { mf } from "@sdxc/microformats/ui";
import { vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { Typeset } from "@sdxc/ui";
import { DocsHub } from "@sdxc/ui/docs";

import type { HubCard } from "~/resources/components/hub-cards";

import HubCards from "~/resources/components/hub-cards";
import PackageHero from "~/resources/components/package-hero";

/** The hub's anchor, which the hero's scroll cue and the snap land on. */
export const LANDING_HUB_ID = "inside";

namespace LandingHub {
	export interface Props {
		/** The package's hand-written entry copy, already rendered. */
		copy?: RemixNode;
		/** The package's own first guides. */
		start: HubCard[];
		/** Everything the package's site holds, each at its own list. */
		cards: HubCard[];
		/** The README's sections other than the API, already rendered. */
		overview?: RemixNode;
	}
}

/** What the hero scrolls to: the package's copy, its cards, then its README. */
export default function LandingHub(handle: Handle<LandingHub.Props>) {
	return () => {
		let { cards, copy, overview, start } = handle.props;

		return (
			<PackageHero.Hub id={LANDING_HUB_ID}>
				<div mix={[vstack({ gap: 10, align: "stretch" }), m("2rem", 0, 0, 0)]}>
					{copy ? <Typeset preset="docs">{copy}</Typeset> : null}

					<DocsHub>
						<HubCards kind="start" title="Start here" cards={start} />
						<HubCards kind="sections" title="What's inside" cards={cards} />
					</DocsHub>

					{overview ? (
						<div mix={[mf("e-content")]}>
							<Typeset preset="docs">{overview}</Typeset>
						</div>
					) : null}
				</div>
			</PackageHero.Hub>
		);
	};
}
