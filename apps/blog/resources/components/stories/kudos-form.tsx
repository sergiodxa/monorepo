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

/** Props of {@link KudosForm}. */
export interface KudosFormProps {
	action: string;
	/** The chapter's kudos, or `null` while they load. */
	count: number | null;
	/** Whether the reader's kudos are among them, which makes the next tap take them back. */
	given: boolean;
	/** The island that sends the form through its frame, where there is one. */
	children?: RemixNode;
}

/** The heart button; a chapter without kudos yet shows no number. */
export function KudosForm(handle: Handle<KudosFormProps>) {
	return () => {
		let { action, count, given } = handle.props;
		return (
			<form method="post" action={action} class="kudos-form">
				<input type="hidden" name="kudos" value={given ? "remove" : "give"} />
				<button type="submit" class="kudos-button" aria-pressed={given ? "true" : "false"}>
					<span class="kudos-heart">
						<HeartIcon size={22} />
						<span class="fill">
							<HeartIcon size={22} />
						</span>
					</span>
					<span>Kudos</span>
					<span class="kudos-count">{count ? count.toLocaleString("en") : ""}</span>
				</button>
				{handle.props.children}
			</form>
		);
	};
}
