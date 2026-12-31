/**
 * Supporting copy as a paragraph, and around the figures of a usage card.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { hstack, vstack } from "@sdxc/u/layout";
import { is, maxIs } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";

import { Card } from "./card.js";
import { Separator } from "./separator.js";
import { Text } from "./text.js";

export default {
	paragraph: () => (
		<div style={{ maxInlineSize: "32rem" }}>
			<Text>
				The workspace belongs to whoever pays for it, and everyone in it can export what they wrote
				at any time, including after the subscription ends.
			</Text>
		</div>
	),
	aroundFigures: () => (
		<Card mix={[is("full"), maxIs("22rem")]}>
			<Card.Header>
				<Card.Title>September usage</Card.Title>
				<Text>Billed on 1 October · Pro plan</Text>
			</Card.Header>
			<Card.Content mix={vstack({ gap: 3, align: "stretch" })}>
				<div mix={hstack({ gap: 2, align: "baseline", justify: "between" })}>
					<Text>Requests</Text>
					<span mix={[text("lg"), weight("semibold")]}>
						1,284,902 <Text>of 2M</Text>
					</span>
				</div>
				<div mix={hstack({ gap: 2, align: "baseline", justify: "between" })}>
					<Text>Bandwidth</Text>
					<span mix={[text("lg"), weight("semibold")]}>
						38.4 <Text>GB</Text>
					</span>
				</div>
				<Separator />
				<Text>Overage is charged at $0.40 per additional 100k requests.</Text>
			</Card.Content>
		</Card>
	),
} satisfies Stories;
