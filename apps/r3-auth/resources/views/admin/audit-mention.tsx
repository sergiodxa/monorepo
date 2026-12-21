/**
 * Whoever an audit entry names, inside its sentence. Somebody who exists is a link to their page. A
 * deleted account or app reads "[deleted]", linked to what is left of its history.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { hover } from "@sdxc/u/state";
import { textDecoration, weight } from "@sdxc/u/typography";

import type { AuditMention as Mention } from "~/app/http/view-models/audit";

/** A deleted account or app: muted, with the account number on hover and the name an app had. */
function Deleted(
	handle: Handle<{ href: string; label: string; name?: string | null; number?: string }>,
) {
	return () => {
		let { href, label, name, number } = handle.props;
		return (
			<a
				href={href}
				title={number}
				mix={[
					fg("neutral.muted"),
					textDecoration("none"),
					hover([fg("neutral.emphasis"), textDecoration("underline")]),
				]}
			>
				{name && `${name} `}
				{label}
			</a>
		);
	};
}

/** Renders a mention, or nothing for an entry that names nobody there. */
export function AuditMention(handle: Handle<{ mention: Mention | null }>) {
	return () => {
		let { mention } = handle.props;
		if (!mention) return null;

		switch (mention.kind) {
			case "person":
			case "app": {
				return (
					<a
						href={mention.href}
						mix={[
							fg("inherit"),
							weight("semibold"),
							textDecoration("none"),
							hover(textDecoration("underline")),
						]}
					>
						{mention.name}
					</a>
				);
			}
			case "deletedPerson": {
				return <Deleted href={mention.href} label={mention.label} number={mention.number} />;
			}
			case "deletedApp": {
				return <Deleted href={mention.href} label={mention.label} name={mention.name} />;
			}
			default: {
				return mention.label;
			}
		}
	};
}
