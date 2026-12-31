/**
 * Every weight, tone and size of a button beside each other, and the states that change how it
 * behaves.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { PlusIcon, TrashIcon } from "@sdxc/icons";
import { flexWrap, hstack } from "@sdxc/u/layout";

import { Button } from "./button.js";

export default {
	variants: () => (
		<div mix={[hstack({ gap: 3, align: "center" }), flexWrap()]}>
			<Button>Solid</Button>
			<Button variant="outline">Outline</Button>
			<Button variant="surface">Surface</Button>
			<Button variant="ghost">Ghost</Button>
		</div>
	),
	colors: () => (
		<div mix={[hstack({ gap: 3, align: "center" }), flexWrap()]}>
			<Button color="brand">Brand</Button>
			<Button color="neutral">Neutral</Button>
			<Button color="success">Success</Button>
			<Button color="warning">Warning</Button>
			<Button color="danger">
				<TrashIcon size={16} aria-hidden="true" />
				Danger
			</Button>
		</div>
	),
	sizes: () => (
		<div mix={[hstack({ gap: 3, align: "center" }), flexWrap()]}>
			<Button size="sm">Small</Button>
			<Button size="md">Medium</Button>
			<Button size="lg">Large</Button>
			<Button size="sm" aria-label="Invite a teammate">
				<PlusIcon size={16} />
			</Button>
		</div>
	),
	pending: () => <Button isPending>Publishing</Button>,
	disabled: () => <Button disabled>Merge blocked</Button>,
} satisfies Stories;
