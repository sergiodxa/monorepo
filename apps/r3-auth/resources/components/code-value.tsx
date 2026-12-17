/**
 * A value people copy somewhere else as it is, such as a client ID, an address, a setup key or
 * a recovery code. One click selects all of it, so a copy never misses a character.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Handle } from "remix/component";

import { raw, userSelect } from "@sdxc/u/general";
import { font } from "@sdxc/u/typography";

/** Renders the value in a fixed-width face, wrapping anywhere when it is too long for its line. */
export function CodeValue(handle: Handle<{ children: string }>) {
	return () => (
		<code
			mix={[
				font("mono"),
				userSelect("all"),
				raw({ overflowWrap: "anywhere", fontSize: "0.8125rem" }),
			]}
		>
			{handle.props.children}
		</code>
	);
}
