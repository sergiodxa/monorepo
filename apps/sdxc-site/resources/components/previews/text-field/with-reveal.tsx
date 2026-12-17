/**
 * Live example for a password `TextField` with its show-password button. The button needs
 * script to change the input, so the field is an island and the button waits for it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { RevealPasswordPreview } from "~/resources/components/previews/mixins-reveal-password";

/** The source the page shows, matching the island's markup. */
const CODE = `<TextField type="password" name="password" autoComplete="current-password">
	<TextField.Label>Password</TextField.Label>
	<TextField.Reveal aria-label="Show password" />
</TextField>`;

/** What the preview registry reads: the title, the source to show, and the island to draw. */
export default {
	title: "Show password",
	code: CODE,
	render: () => <RevealPasswordPreview />,
};
