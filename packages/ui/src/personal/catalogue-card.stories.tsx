/**
 * A typed library card on ruled stock: a full card with a note in the owner's hand, and a long
 * entry whose lines keep to the ruling.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { HeadingScope } from "../components/heading-scope.js";

import { CatalogueCard } from "./catalogue-card.js";

export default {
	book: () => (
		<HeadingScope level={2}>
			<CatalogueCard mix={css({ maxInlineSize: "34rem" })}>
				<CatalogueCard.Call>
					<span>FEN 26·312</span>
					<span>Winter shelf</span>
				</CatalogueCard.Call>
				<CatalogueCard.Heading>FENWICK, Ada.</CatalogueCard.Heading>
				<CatalogueCard.Body>The Weather in the House. 2026. 312 pp.</CatalogueCard.Body>
				<CatalogueCard.Note>
					Read it a chapter a night, the way it asks to be read.
				</CatalogueCard.Note>
			</CatalogueCard>
		</HeadingScope>
	),
	longEntry: () => (
		<HeadingScope level={2}>
			<CatalogueCard mix={css({ maxInlineSize: "34rem" })}>
				<CatalogueCard.Call>
					<span>ACH 71·148 / LP</span>
					<span>Records, second shelf from the window</span>
				</CatalogueCard.Call>
				<CatalogueCard.Heading>
					ACHTERBERG TRIO, with the Harbour Commissioners’ Brass Band.
				</CatalogueCard.Heading>
				<CatalogueCard.Body>
					Felt Hammers: Pieces for Upright Piano, Tram Bell and Rain. Recorded at the Old Customs
					House over four evenings in November 1971, with the windows open.
				</CatalogueCard.Body>
				<CatalogueCard.Body>Two sides. 41 min. Sleeve foxed, disc clean.</CatalogueCard.Body>
				<CatalogueCard.Note>
					Lent to Oskar in March and back by June, with a second copy he found on a market stall.
				</CatalogueCard.Note>
			</CatalogueCard>
		</HeadingScope>
	),
} satisfies Stories;
