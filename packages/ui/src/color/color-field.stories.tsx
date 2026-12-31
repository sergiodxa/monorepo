/**
 * Colors typed as text beside the swatch they paint: in each notation, with a value to correct,
 * and disabled.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { clientEntry } from "@remix-run/component";
import { vstack } from "@sdxc/u/layout";
import { maxIs } from "@sdxc/u/size";

import { ColorField } from "./color-field.js";
import { colorPreview } from "./mixins/color-preview.js";

/** Three theme tokens as an island, so each swatch follows the typing. */
export const ThemeTokens = clientEntry(import.meta.url, function ThemeTokens() {
	return () => (
		<form mix={[vstack({ gap: 5, align: "stretch" }), maxIs("22rem")]}>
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
				name="accentColor"
				format="hsl"
				defaultValue="hsl(150 70% 40%)"
				mix={[colorPreview()]}
			>
				<ColorField.Label>Accent</ColorField.Label>
				<ColorField.Description>Badges and highlights.</ColorField.Description>
			</ColorField>
		</form>
	);
});

export default {
	notations: () => <ThemeTokens />,
	invalid: () => (
		<ColorField
			name="themeColor"
			format="hsl"
			defaultValue="hsl(48, 96%, 70%)"
			mix={[maxIs("22rem")]}
		>
			<ColorField.Label>Theme color</ColorField.Label>
			<ColorField.Error>
				White text on this color falls below a 4.5:1 contrast ratio.
			</ColorField.Error>
		</ColorField>
	),
	disabled: () => (
		<ColorField name="brandColor" defaultValue="#16a34a" disabled mix={[maxIs("22rem")]}>
			<ColorField.Label>Brand</ColorField.Label>
			<ColorField.Description>Only an owner can change the brand color.</ColorField.Description>
		</ColorField>
	),
} satisfies Stories;
