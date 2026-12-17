/**
 * The button behind a link sent by email, for the links that change something. Opening one
 * changes nothing, so a mail scanner that follows it leaves it for its reader.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { is } from "@sdxc/u/size";
import { Button, Form } from "@sdxc/ui";

import FlowLayout from "~/resources/layouts/flow";

namespace ConfirmLinkView {
	export interface Props {
		title: string;
		description: string;
		/** Where the button posts. */
		action: string;
		/** The parts of the link, posted back by the button. */
		fields: Record<string, string>;
		submit: string;
	}
}

/** Renders the question and its one answer. */
export default function ConfirmLinkView(handle: Handle<ConfirmLinkView.Props>) {
	return () => {
		let { title, description, action, fields, submit } = handle.props;

		return (
			<FlowLayout title={title} description={description}>
				<Form method="post" action={action}>
					{Object.entries(fields).map(([name, value]) => (
						<input key={name} type="hidden" name={name} value={value} />
					))}
					<Button type="submit" color="brand" mix={[is("100%")]}>
						{submit}
					</Button>
				</Form>
			</FlowLayout>
		);
	};
}
