/**
 * A titled block of a hub's cards: the pages a newcomer starts at, or every section with its
 * size. The documentation hub and each package's own page are built from it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { DocsHub } from "@sdxc/ui/docs";

/** One card of a hub: where it goes, what it covers, and the line above or below it. */
export interface HubCard {
	title: string;
	href: string;
	description: string;
	/** The small line above a start card's title. */
	eyebrow?: string;
	/** A section's size, worded for a reader scanning the cards. */
	count?: string;
}

namespace HubCards {
	export interface Props {
		/** `start` draws the larger cards a newcomer begins at, `sections` the rest. */
		kind: "start" | "sections";
		title: string;
		cards: HubCard[];
	}
}

/** One titled block of cards inside a `DocsHub`, drawing nothing when it has no card. */
export default function HubCards(handle: Handle<HubCards.Props>) {
	return () => {
		let { cards, kind, title } = handle.props;
		if (cards.length === 0) return null;

		return (
			<DocsHub.Block kind={kind}>
				<DocsHub.BlockTitle>{title}</DocsHub.BlockTitle>
				<DocsHub.List>
					{cards.map((card) => (
						<DocsHub.Card key={card.href} href={card.href}>
							{card.eyebrow ? <DocsHub.CardEyebrow>{card.eyebrow}</DocsHub.CardEyebrow> : null}
							<DocsHub.CardTitle>{card.title}</DocsHub.CardTitle>
							<DocsHub.CardDescription>{card.description}</DocsHub.CardDescription>
							{card.count ? <DocsHub.CardCount>{card.count}</DocsHub.CardCount> : null}
						</DocsHub.Card>
					))}
				</DocsHub.List>
			</DocsHub.Block>
		);
	};
}
