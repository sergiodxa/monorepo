/**
 * Lines between the rows of a card and between the words of a row.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { hstack, vstack } from "@sdxc/u/layout";
import { is, maxIs } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";

import { Badge } from "./badge.js";
import { Card } from "./card.js";
import { Separator } from "./separator.js";
import { Text } from "./text.js";

export default {
	inCard: () => (
		<Card mix={[is("full"), maxIs("24rem")]}>
			<Card.Header>
				<Card.Title>sergiodxa/monorepo</Card.Title>
				<Card.Description>Small TypeScript packages built on web standards.</Card.Description>
			</Card.Header>
			<Card.Content mix={vstack({ gap: 3, align: "stretch" })}>
				<div mix={[hstack({ gap: 4, align: "center" }), text("sm"), weight("medium")]}>
					<span>TypeScript</span>
					<Separator aria-orientation="vertical" />
					<span>MIT</span>
					<Separator aria-orientation="vertical" />
					<span>51 packages</span>
				</div>
				<Separator />
				<div mix={hstack({ gap: 2, align: "center", justify: "between" })}>
					<Text>Latest release</Text>
					<Badge color="success" variant="secondary">
						2026.9.17
					</Badge>
				</div>
				<Separator />
				<div mix={hstack({ gap: 2, align: "center", justify: "between" })}>
					<Text>Last deploy</Text>
					<Text>12 minutes ago</Text>
				</div>
			</Card.Content>
		</Card>
	),
	vertical: () => (
		<div mix={hstack({ gap: 4, align: "center" })}>
			<Text>Docs</Text>
			<Separator aria-orientation="vertical" />
			<Text>Changelog</Text>
			<Separator aria-orientation="vertical" />
			<Text>Status</Text>
		</div>
	),
} satisfies Stories;
