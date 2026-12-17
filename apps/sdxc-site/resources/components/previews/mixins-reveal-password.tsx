/**
 * Live preview island for `revealPassword()`: a password field whose `TextField.Reveal`
 * button shows what is typed and hides it again, which is the mixin at work.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { is } from "@sdxc/u/size";
import { TextField } from "@sdxc/ui";
import { clientEntry } from "remix/component";

/** The source the page shows: the mixin on a button of your own. */
const CODE = `<input id="password" type="password" name="password" />
<button
	type="button"
	hidden
	commandfor="password"
	command={REVEAL_PASSWORD_COMMAND}
	aria-label="Show password"
	aria-pressed="false"
	mix={revealPassword()}
>
	<EyeIcon />
</button>`;

/** A password field with its reveal button, hydrated so pressing it changes the input. */
export const RevealPasswordPreview = clientEntry(import.meta.url, function RevealPasswordPreview() {
	return () => (
		<TextField
			type="password"
			name="password"
			defaultValue="correct horse battery"
			autoComplete="off"
			mix={[is("18rem")]}
		>
			<TextField.Label>Password</TextField.Label>
			<TextField.Reveal aria-label="Show password" />
		</TextField>
	);
});

/** What the preview registry reads: the source to show, and the island to draw. */
export default {
	code: CODE,
	render: () => <RevealPasswordPreview />,
};
