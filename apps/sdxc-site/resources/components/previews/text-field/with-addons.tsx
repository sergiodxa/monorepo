/**
 * Live example for `TextField` with a prefix and a suffix. The addon joins the input as
 * one field, describes it, and focuses it when clicked, all from server markup, so the
 * example needs no island of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { vstack } from "@sdxc/u/layout";
import { is } from "@sdxc/u/size";
import { TextField } from "@sdxc/ui";

/** The source the page shows, matching the markup below apart from the preview's own sizing. */
const CODE = `<TextField name="slug" defaultValue="northwind">
	<TextField.Label>Workspace URL</TextField.Label>
	<TextField.Prefix>pulse.dev/</TextField.Prefix>
	<TextField.Description>Teammates open the workspace at this address.</TextField.Description>
</TextField>
<TextField name="budget" type="number" defaultValue="250">
	<TextField.Label>Monthly budget</TextField.Label>
	<TextField.Prefix>$</TextField.Prefix>
</TextField>
<TextField name="threshold" type="number" defaultValue="800">
	<TextField.Label>Alert after</TextField.Label>
	<TextField.Suffix>ms</TextField.Suffix>
</TextField>`;

/** What the preview registry reads: the title, the source to show, and the markup to draw. */
export default {
	title: "With a prefix or suffix",
	code: CODE,
	render: () => (
		<div mix={[vstack({ gap: 4, align: "stretch" }), is("24rem")]}>
			<TextField name="slug" defaultValue="northwind">
				<TextField.Label>Workspace URL</TextField.Label>
				<TextField.Prefix>pulse.dev/</TextField.Prefix>
				<TextField.Description>Teammates open the workspace at this address.</TextField.Description>
			</TextField>
			<TextField name="budget" type="number" defaultValue="250">
				<TextField.Label>Monthly budget</TextField.Label>
				<TextField.Prefix>$</TextField.Prefix>
			</TextField>
			<TextField name="threshold" type="number" defaultValue="800">
				<TextField.Label>Alert after</TextField.Label>
				<TextField.Suffix>ms</TextField.Suffix>
			</TextField>
		</div>
	),
};
