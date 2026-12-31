/**
 * Live preview island for `comboboxToggle()`: a field with a native list of suggestions whose
 * button opens it, which is the mixin at work without a popup of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { is } from "@sdxc/u/size";
import { ComboBox, Label } from "@sdxc/ui";
import { comboboxToggle } from "@sdxc/ui/mixins";
import { clientEntry } from "remix/component";

/** The source the page shows, matching the markup below apart from the preview's own sizing. */
const CODE = `<ComboBox>
	<Label htmlFor="fruit">Fruit</Label>
	<ComboBox.Group>
		<ComboBox.Input id="fruit" name="fruit" list="fruit-options" />
		<ComboBox.Button aria-label="Show fruits" mix={comboboxToggle()} />
	</ComboBox.Group>
	<datalist id="fruit-options">
		<option value="Apple" />
		<option value="Banana" />
		<option value="Cherry" />
	</datalist>
</ComboBox>`;

/** A fruit field hydrated so its button opens the browser's suggestions. */
export const ComboboxTogglePreview = clientEntry(import.meta.url, function ComboboxTogglePreview() {
	return () => (
		<ComboBox mix={[is("18rem")]}>
			<Label htmlFor="preview-toggle-fruit">Fruit</Label>
			<ComboBox.Group>
				<ComboBox.Input
					id="preview-toggle-fruit"
					name="fruit"
					list="preview-toggle-fruit-options"
				/>
				<ComboBox.Button aria-label="Show fruits" mix={comboboxToggle()} />
			</ComboBox.Group>
			<datalist id="preview-toggle-fruit-options">
				<option value="Apple" />
				<option value="Banana" />
				<option value="Cherry" />
			</datalist>
		</ComboBox>
	);
});

/** What the preview registry reads: the source to show, and the island to draw. */
export default { code: CODE, render: () => <ComboboxTogglePreview /> };
