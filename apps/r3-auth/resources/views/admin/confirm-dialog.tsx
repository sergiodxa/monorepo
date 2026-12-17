/**
 * The confirmation in front of every destructive admin action: a native modal dialog any
 * button on the page opens by id, holding a real form that posts the page's `intent`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { Confirm } from "@sdxc/ui";

export namespace ConfirmDialog {
	/** Copy for one confirmation. */
	export interface Copy {
		/** Names what is about to happen, and to what. */
		title: string;
		/** Says what it takes away. */
		description: string;
		confirm: string;
		cancel: string;
	}

	export interface Props {
		/** The id a trigger's `commandfor` names, unique on the page. */
		id: string;
		copy: Copy;
		/** Hidden fields posted with the confirmation, always including `intent`. */
		fields: Record<string, string>;
	}
}

/**
 * Renders the dialog; it posts to the page it is on, which owns the action. Its key names the record
 * it acts on, so a list that moves up never hands an open confirmation to the next row.
 */
export function ConfirmDialog(handle: Handle<ConfirmDialog.Props>) {
	return () => {
		let { id, copy, fields } = handle.props;

		return (
			<Confirm id={id} data-rmx-key={[id, ...Object.values(fields)].join(":")} color="danger">
				<Confirm.Form>
					{Object.entries(fields).map(([name, value]) => (
						<input key={name} type="hidden" name={name} value={value} />
					))}
					<Confirm.Header>
						<Confirm.Title>{copy.title}</Confirm.Title>
						<Confirm.Description>{copy.description}</Confirm.Description>
					</Confirm.Header>
					<Confirm.Footer>
						<Confirm.Cancel>{copy.cancel}</Confirm.Cancel>
						<Confirm.Action>{copy.confirm}</Confirm.Action>
					</Confirm.Footer>
				</Confirm.Form>
			</Confirm>
		);
	};
}
