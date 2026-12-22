/**
 * The kudos button and its form, one markup for the cached page's placeholder and the reader's
 * own frame, so the count fills in without moving anything around it. It is a plain `POST`, so
 * giving kudos works where no script runs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { HeartIcon } from "@sdxc/icons";

import { READER_KUDOS_MAX } from "~/config/kudos";

/** Props of {@link KudosForm}. */
export interface KudosFormProps {
	action: string;
	/** The chapter's kudos, or `null` while they load. */
	count: number | null;
	/** How many of them are the reader's own; with any, the next tap takes them back. */
	given: number;
	/** The island that sends the form through its frame, where there is one. */
	children?: RemixNode;
}

/**
 * How many characters the count can reach while this reader holds the button, which its box keeps
 * free from the start so the heart stays put as the number gains a digit.
 */
function countWidth(count: number, given: number): number {
	return (count - given + READER_KUDOS_MAX).toLocaleString("en").length;
}

/** The heart button; a chapter without kudos yet shows no number. */
export function KudosForm(handle: Handle<KudosFormProps>) {
	return () => {
		let { action, count, given } = handle.props;
		return (
			<form
				method="post"
				action={action}
				class="kudos-form"
				data-count={count ?? 0}
				data-given={given}
			>
				<input type="hidden" name="kudos" value={given > 0 ? "remove" : "give"} />
				<button type="submit" class="kudos-button" aria-pressed={given > 0 ? "true" : "false"}>
					<span class="kudos-heart">
						<HeartIcon size={22} />
						<span class="fill">
							<HeartIcon size={22} />
						</span>
					</span>
					<span>Kudos</span>
					<span class="kudos-count" style={{ "--digits": countWidth(count ?? 0, given) }}>
						{count ? count.toLocaleString("en") : ""}
					</span>
				</button>
				{handle.props.children}
			</form>
		);
	};
}
