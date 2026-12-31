/**
 * The parts a compound component is put together from, under the host they hang off.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import CompositionTree from "~/resources/components/composition-tree";

export default {
	usual: () => (
		<CompositionTree
			host="Attachment"
			parts={[
				{
					name: "Attachment.Icon",
					description: "The kind of file, from `kind`.",
					props: { rows: [], inherits: [] },
				},
				{
					name: "Attachment.DescriptionWithALongName",
					description:
						"The size and the state of the upload, on one line that wraps when the attachment is narrow and the state has a reason to give.",
					props: { rows: [], inherits: [] },
				},
			]}
		/>
	),
} satisfies Stories;
