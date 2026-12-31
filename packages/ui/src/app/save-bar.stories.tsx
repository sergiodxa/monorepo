/**
 * The save bar at the end of a form: it stays away until a field changes, and Discard brings the
 * form back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { vstack } from "@sdxc/u/layout";

import { Button } from "../components/button.js";
import { TextField } from "../components/text-field.js";

import { SaveBar } from "./save-bar.js";

export default {
	changeAField: () => (
		<form method="post" action="/monitors/api" mix={vstack({ gap: 4, align: "stretch" })}>
			<TextField name="name" defaultValue="Public API">
				<TextField.Label>Name</TextField.Label>
			</TextField>
			<TextField name="url" type="url" defaultValue="https://api.acme.com/health">
				<TextField.Label>URL</TextField.Label>
			</TextField>
			<Button type="submit">Save monitor</Button>
			<SaveBar labels={{ message: "Unsaved changes" }}>
				<SaveBar.Discard>Discard</SaveBar.Discard>
				<SaveBar.Save>
					Save <SaveBar.Shortcut>⌘S</SaveBar.Shortcut>
				</SaveBar.Save>
			</SaveBar>
		</form>
	),
} satisfies Stories;
