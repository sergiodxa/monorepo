/**
 * Every tone of the badge in each weight, and one with an icon.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { CircleXIcon } from "@sdxc/icons";
import { flexWrap, hstack } from "@sdxc/u/layout";

import { Badge } from "./badge.js";

/** Every tone a badge takes. */
const COLORS = ["brand", "neutral", "success", "warning", "danger"] as const;

export default {
	solid: () => (
		<div mix={[hstack({ gap: 2 }), flexWrap()]}>
			{COLORS.map((color) => (
				<Badge key={color} color={color}>
					{color}
				</Badge>
			))}
		</div>
	),
	secondary: () => (
		<div mix={[hstack({ gap: 2 }), flexWrap()]}>
			{COLORS.map((color) => (
				<Badge key={color} color={color} variant="secondary">
					{color}
				</Badge>
			))}
		</div>
	),
	outline: () => (
		<div mix={[hstack({ gap: 2 }), flexWrap()]}>
			{COLORS.map((color) => (
				<Badge key={color} color={color} variant="outline">
					{color}
				</Badge>
			))}
		</div>
	),
	withIcon: () => (
		<Badge color="danger" variant="secondary">
			<Badge.Icon>
				<CircleXIcon />
			</Badge.Icon>
			<Badge.Text>3 checks failed</Badge.Text>
		</Badge>
	),
} satisfies Stories;
