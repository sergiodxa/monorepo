/**
 * The text field empty, refused by the server, and locked, plus a form that sends two of them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { vstack } from "@sdxc/u/layout";

import { Button } from "./button.js";
import { TextField } from "./text-field.js";

export default {
	empty: () => (
		<TextField name="name" placeholder="Acme Design">
			<TextField.Label>Workspace name</TextField.Label>
			<TextField.Description>Shown to everyone you invite.</TextField.Description>
		</TextField>
	),
	refused: () => (
		<TextField type="email" name="email" defaultValue="billing@acme" aria-invalid="true">
			<TextField.Label>Billing email</TextField.Label>
			<TextField.Error>Enter an address we can invoice.</TextField.Error>
		</TextField>
	),
	disabled: () => (
		<TextField name="slug" defaultValue="acme" disabled>
			<TextField.Label>Address</TextField.Label>
			<TextField.Description>Fixed once the workspace exists.</TextField.Description>
		</TextField>
	),
	inForm: () => (
		<form method="post" action="/workspaces" mix={vstack({ gap: 4, align: "stretch" })}>
			<TextField name="name" defaultValue="Acme Design" required>
				<TextField.Label>Workspace name</TextField.Label>
			</TextField>
			<TextField type="email" name="email" defaultValue="billing@acme.com" required>
				<TextField.Label>Billing email</TextField.Label>
			</TextField>
			<Button type="submit">Create workspace</Button>
		</form>
	),
} satisfies Stories;
