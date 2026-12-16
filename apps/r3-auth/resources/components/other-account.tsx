/**
 * The way out of a step that asks one particular person for something: back to the start of
 * the same sign-in, as someone else.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { text } from "@sdxc/u/typography";
import { Button, Form } from "@sdxc/ui";

import routes from "~/routes/web";

/** Renders the button as quiet as the links around it, named by its children. */
export default function OtherAccount(handle: Handle<{ children: string }>) {
	return () => (
		<Form method="post" action={routes.emailCode.cancel.href()} data-rmx-document="">
			<Button
				type="submit"
				color="neutral"
				variant="ghost"
				mix={[
					fg("neutral.muted"),
					text("sm"),
					raw({
						minBlockSize: 0,
						blockSize: "auto",
						padding: 0,
						border: 0,
						fontWeight: "inherit",
						textDecoration: "underline",
						"&, &:hover, &:active": { background: "none" },
					}),
				]}
			>
				{handle.props.children}
			</Button>
		</Form>
	);
}
