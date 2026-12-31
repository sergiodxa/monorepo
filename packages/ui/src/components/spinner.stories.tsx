/**
 * The spinner turning in each size and color, and beside the work it stands for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { hstack, vstack } from "@sdxc/u/layout";
import { is, maxIs } from "@sdxc/u/size";

import { spin } from "../animations/index.js";

import { Card } from "./card.js";
import { Spinner } from "./spinner.js";
import { Text } from "./text.js";

/** Every color the spinner comes in. */
const COLORS = ["neutral", "brand", "success", "warning", "danger"] as const;

export default {
	sizes: () => (
		<div mix={hstack({ gap: 5, align: "center" })}>
			<Spinner size="sm" mix={spin()} aria-label="Loading, small" />
			<Spinner size="md" mix={spin()} aria-label="Loading, medium" />
			<Spinner size="lg" mix={spin()} aria-label="Loading, large" />
		</div>
	),
	colors: () => (
		<div mix={hstack({ gap: 5, align: "center" })}>
			{COLORS.map((color) => (
				<Spinner key={color} color={color} mix={spin()} aria-label={`Loading, in ${color}`} />
			))}
		</div>
	),
	besideText: () => (
		<div mix={hstack({ gap: 2, align: "center" })}>
			<Spinner size="sm" mix={spin()} aria-label="Checking the domain" />
			<Text>Checking DNS for acme.com…</Text>
		</div>
	),
	inCard: () => (
		<Card mix={[is("full"), maxIs("16rem")]}>
			<Card.Content mix={vstack({ gap: 3, align: "center" })}>
				<Spinner
					color="brand"
					size="lg"
					mix={spin({ duration: "900ms" })}
					aria-label="Loading usage"
				/>
				<Text>Loading this month’s usage</Text>
			</Card.Content>
		</Card>
	),
} satisfies Stories;
