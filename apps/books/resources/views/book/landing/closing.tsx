/**
 * The landing's last page: one line to leave a reader on, with the hero's two actions again so
 * nobody scrolls back up to buy.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { ClosingCta, LandingHeader } from "@sdxc/ui/landing";

import type { BookCopy } from "~/resources/content/books";

import Actions from "~/resources/views/book/landing/actions";

namespace Closing {
	export interface Props {
		copy: BookCopy["closing"];
		/** The lowest price a reader can pay today, quoted on the buy button. */
		from: string;
		/** Whether the page has a free chapter to link to. */
		sample: boolean;
	}
}

/**
 * Centres the last line over the actions, the only band of the page set on its axis.
 *
 * @param handle Runtime handle carrying the last line and the price.
 * @returns The render function producing the band.
 */
export default function Closing(handle: Handle<Closing.Props>) {
	return () => {
		let { copy, from, sample } = handle.props;

		return (
			<ClosingCta tone="plain" ruled>
				<LandingHeader layout="center">
					<LandingHeader.Eyebrow>The last page</LandingHeader.Eyebrow>
					<LandingHeader.Title>{copy.title}</LandingHeader.Title>
					<LandingHeader.Description>{copy.description}</LandingHeader.Description>
					<LandingHeader.Actions>
						<Actions from={from} sample={sample} />
					</LandingHeader.Actions>
				</LandingHeader>
			</ClosingCta>
		);
	};
}
