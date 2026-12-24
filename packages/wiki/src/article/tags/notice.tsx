/**
 * A framed message set apart from the text, such as "this changes in the next version".
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";

import { Callout } from "@sdxc/ui/callout";

import { Prose } from "../prose.js";
import { ArticleScope } from "../scope.js";

/** The kinds a notice may have, from adding context to warning of loss. */
export const NOTICE_KINDS = ["note", "tip", "warning", "danger"] as const;

/** Types of {@link Notice}. */
export namespace Notice {
	/** The attributes of `<notice kind="warning">`. */
	export interface Props {
		/** @default "note" */
		kind?: (typeof NOTICE_KINDS)[number];
		/** @default the kind's name in the interface's language */
		title?: string;
		children?: RemixNode;
	}
}

/** Draws the message under its title. */
export function Notice(handle: Handle<Notice.Props>) {
	return () => {
		let { kind = "note", title, children } = handle.props;
		let { translate } = handle.context.get(ArticleScope);
		return (
			<Callout kind={kind}>
				<Callout.Title>{title ?? translate(`notice.${kind}`)}</Callout.Title>
				<Prose>{children}</Prose>
			</Callout>
		);
	};
}
