/**
 * Live preview island for `ColorField`. The wrapper composes a label, a text control whose
 * native `pattern` constrains the chosen notation, a live swatch and the description and
 * error slots — a plain form field, typed rather than picked.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { vstack } from "@sdxc/u/layout";
import { is, maxIs } from "@sdxc/u/size";
import { ColorField, colorPreview } from "@sdxc/ui/color";
import { clientEntry } from "remix/component";

/** The source the page shows, matching the markup below. */
const CODE = `<form mix={[vstack({ gap: 5, align: "stretch" }), is("100%"), maxIs("22rem")]}>
	<ColorField name="brandColor" format="hex" defaultValue="#3b82f6" mix={[colorPreview()]}>
		<ColorField.Label>Brand</ColorField.Label>
		<ColorField.Description>Buttons, links and focus rings.</ColorField.Description>
	</ColorField>
	<ColorField name="surfaceColor" format="rgb" defaultValue="rgb(24 24 27)" mix={[colorPreview()]}>
		<ColorField.Label>Surface</ColorField.Label>
		<ColorField.Description>Panel and sheet backgrounds.</ColorField.Description>
	</ColorField>
	<ColorField name="dangerColor" format="hsl" defaultValue="hsl(0 84% 60%)" mix={[colorPreview()]}>
		<ColorField.Label>Danger</ColorField.Label>
		<ColorField.Description>Destructive actions and failed states.</ColorField.Description>
		<ColorField.Error>This one has not passed contrast against the surface yet.</ColorField.Error>
	</ColorField>
</form>`;

/** Three theme tokens typed in three notations, hydrated so each swatch follows the typing. */
export const ColorFieldPreview = clientEntry(import.meta.url, function ColorFieldPreview() {
	return () => (
		<form mix={[vstack({ gap: 5, align: "stretch" }), is("100%"), maxIs("22rem")]}>
			<ColorField name="brandColor" format="hex" defaultValue="#3b82f6" mix={[colorPreview()]}>
				<ColorField.Label>Brand</ColorField.Label>
				<ColorField.Description>Buttons, links and focus rings.</ColorField.Description>
			</ColorField>
			<ColorField
				name="surfaceColor"
				format="rgb"
				defaultValue="rgb(24 24 27)"
				mix={[colorPreview()]}
			>
				<ColorField.Label>Surface</ColorField.Label>
				<ColorField.Description>Panel and sheet backgrounds.</ColorField.Description>
			</ColorField>
			<ColorField
				name="dangerColor"
				format="hsl"
				defaultValue="hsl(0 84% 60%)"
				mix={[colorPreview()]}
			>
				<ColorField.Label>Danger</ColorField.Label>
				<ColorField.Description>Destructive actions and failed states.</ColorField.Description>
				<ColorField.Error>
					This one has not passed contrast against the surface yet.
				</ColorField.Error>
			</ColorField>
		</form>
	);
});

/** What the preview registry reads: the source to show, and the island to draw. */
export default { code: CODE, render: () => <ColorFieldPreview /> };
