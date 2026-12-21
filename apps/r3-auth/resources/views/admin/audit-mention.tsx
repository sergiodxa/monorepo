/**
 * Whoever an audit entry names, inside its sentence. Somebody who exists is a link to their page. A
 * deleted account or app is a dashed chip that says so, linked to what is left of its history, so
 * nobody takes it for a person called "Deleted account".
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { LayoutGridIcon, UserXIcon } from "@sdxc/icons";
import { bg, border, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { gap, inlineFlex, items } from "@sdxc/u/layout";
import { pi } from "@sdxc/u/size";
import { hover } from "@sdxc/u/state";
import { tabularNums, text, textDecoration, weight } from "@sdxc/u/typography";

import type { AuditMention as Mention } from "~/app/http/view-models/audit";

/** The chip a deleted account or app is named with. */
function DeletedChip(
	handle: Handle<{ href: string; label: string; detail: string | null; app?: boolean }>,
) {
	return () => {
		let { href, label, detail, app } = handle.props;
		let Icon = app ? LayoutGridIcon : UserXIcon;
		return (
			<a
				href={href}
				mix={[
					inlineFlex(),
					items("center"),
					gap(1),
					pi(1.5),
					rounded("md"),
					border({ width: 1, style: "dashed", color: "neutral.solid" }),
					bg("neutral.tint"),
					fg("neutral.muted"),
					text("sm"),
					tabularNums(),
					textDecoration("none"),
					raw({ verticalAlign: "bottom", maxInlineSize: "100%" }),
					hover([bg("neutral.bg-tint-hover"), fg("neutral.emphasis")]),
				]}
			>
				<Icon size={14} aria-hidden="true" />
				<span>{label}</span>
				{detail && <strong mix={[weight("medium")]}>{detail}</strong>}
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
				return <DeletedChip href={mention.href} label={mention.label} detail={mention.number} />;
			}
			case "deletedApp": {
				return <DeletedChip href={mention.href} label={mention.label} detail={mention.name} app />;
			}
			default: {
				return mention.label;
			}
		}
	};
}
