/**
 * How many kudos a story or a chapter has, as a heart and a number that a screen reader hears by
 * name.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { HeartIcon } from "@sdxc/icons";

/** A count of kudos as a heart and a number, named for screen readers; none renders nothing. */
export function KudosCount(handle: Handle<{ count: number }>) {
	return () => {
		let { count } = handle.props;
		if (count === 0) return null;
		let number = count.toLocaleString("en");
		return (
			<span class="kudos-total" role="img" aria-label={`${number} kudos`}>
				<HeartIcon size="0.95em" />
				{number}
			</span>
		);
	};
}
