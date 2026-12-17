/**
 * What someone acting for a person may do in an app, one permission per line in the app's own
 * words. A settings row's help is a paragraph, so the list is built from elements one can hold.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { CheckIcon } from "@sdxc/icons";
import { fg } from "@sdxc/u/color";
import { hstack, shrink, vstack } from "@sdxc/u/layout";
import { mbs } from "@sdxc/u/size";

/** Renders the list; with nothing in it, nothing at all. */
export function PermissionList(handle: Handle<{ permissions: string[] }>) {
	return () => {
		let { permissions } = handle.props;
		if (permissions.length === 0) return null;

		return (
			<span role="list" mix={[vstack({ gap: 1.5 })]}>
				{permissions.map((permission) => (
					<span key={permission} role="listitem" mix={[hstack({ gap: 2, align: "start" })]}>
						<CheckIcon
							size={14}
							aria-hidden="true"
							mix={[shrink(0), mbs(0.75), fg("neutral.muted")]}
						/>
						<span mix={[fg("neutral.emphasis")]}>{permission}</span>
					</span>
				))}
			</span>
		);
	};
}
