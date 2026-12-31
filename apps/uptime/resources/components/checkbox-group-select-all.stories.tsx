/**
 * The box that ticks a whole group, with none, some and every one of its boxes ticked.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle } from "remix/component";

import { vstack } from "@sdxc/u/layout";

import StoryIntl from "~/app/test/story-intl";
import CheckboxGroupSelectAll from "~/resources/components/checkbox-group-select-all";

const NAMES = ["Home page", "Checkout", "Primary database"];

/** A group of three boxes with the first `ticked` of them ticked. */
function Group(handle: Handle<{ ticked: number }>) {
	return () => (
		<StoryIntl>
			<div mix={vstack({ gap: 2 })}>
				<CheckboxGroupSelectAll groupId="group" />
				<div id="group" mix={vstack({ gap: 2 })}>
					{NAMES.map((name, index) => (
						<label key={name}>
							<input type="checkbox" name="monitor" defaultChecked={index < handle.props.ticked} />{" "}
							{name}
						</label>
					))}
				</div>
			</div>
		</StoryIntl>
	);
}

export default {
	none: () => <Group ticked={0} />,
	some: () => <Group ticked={1} />,
	every: () => <Group ticked={3} />,
} satisfies Stories;
