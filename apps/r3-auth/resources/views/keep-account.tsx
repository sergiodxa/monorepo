/**
 * The question someone gets on signing in to an account they asked to delete: keep it and go on,
 * or let it go.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { vstack } from "@sdxc/u/layout";
import { is } from "@sdxc/u/size";
import { Button, Form } from "@sdxc/ui";

import FlowLayout from "~/resources/layouts/flow";
import routes from "~/routes/web";

namespace KeepAccountView {
	export interface Props {
		title: string;
		description: string;
		keep: string;
		leave: string;
	}
}

/** Renders the question with keeping as the main answer. */
export default function KeepAccountView(handle: Handle<KeepAccountView.Props>) {
	return () => {
		let { title, description, keep, leave } = handle.props;

		return (
			<FlowLayout title={title} description={description}>
				<Form method="post" action={routes.keepAccount.action.href()}>
					<div mix={[vstack({ gap: 2, align: "stretch" })]}>
						<Button type="submit" name="intent" value="keep" color="brand" mix={[is("100%")]}>
							{keep}
						</Button>
						<Button
							type="submit"
							name="intent"
							value="leave"
							color="neutral"
							variant="ghost"
							mix={[is("100%")]}
						>
							{leave}
						</Button>
					</div>
				</Form>
			</FlowLayout>
		);
	};
}
