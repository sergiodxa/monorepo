/**
 * A label over its input, beside an optional note, and wrapped around a checkbox.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { fg } from "@sdxc/u/color";
import { hstack, vstack } from "@sdxc/u/layout";
import { maxIs } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";

import { Description } from "./description.js";
import { Input } from "./input.js";
import { Label } from "./label.js";

export default {
	profileForm: () => (
		<form mix={[vstack({ gap: 5, align: "stretch" }), maxIs("22rem")]}>
			<div mix={vstack({ gap: 2, align: "stretch" })}>
				<Label htmlFor="display-name">Display name</Label>
				<Input
					id="display-name"
					name="displayName"
					defaultValue="Sergio"
					required
					aria-describedby="display-name-hint"
				/>
				<Description id="display-name-hint">Shown on every comment you leave.</Description>
			</div>
			<div mix={vstack({ gap: 2, align: "stretch" })}>
				<Label htmlFor="company" mix={hstack({ gap: 2, justify: "between" })}>
					Company
					<span mix={[text("xs"), fg("neutral.muted")]}>Optional</span>
				</Label>
				<Input id="company" name="company" placeholder="Where you work" />
			</div>
			<Label mix={hstack({ gap: 2, align: "center" })}>
				<input type="checkbox" name="digest" defaultChecked />
				Send me the weekly digest
			</Label>
		</form>
	),
	wrappingControl: () => (
		<Label mix={hstack({ gap: 2, align: "center" })}>
			Email me product updates from Acme
			<input type="checkbox" name="newsletter" />
		</Label>
	),
} satisfies Stories;
