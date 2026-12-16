/**
 * The form that sets a new password for an already-validated recovery link. The
 * token rides as a hidden POST field, keeping it off the query string, `Referer`
 * headers, and access logs, and posts back to the page that rendered it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Form as FormTypes } from "@sdxc/ui";
import type { Handle } from "remix/component";

import { is } from "@sdxc/u/size";
import { Button, Card, Form, TextField } from "@sdxc/ui";

import FlowLayout from "~/resources/layouts/flow";
import routes from "~/routes/web";

namespace ResetPasswordView {
	export interface Props {
		/** Page heading. */
		title: string;
		/** Sentence under the heading. */
		description: string;
		/** The single-use token this form spends, carried hidden. */
		token: string;
		/** The new-password field's caption and the rule it has to meet, which a refusal replaces. */
		password: { label: string; description: string };
		/** Caption of the field that repeats it. */
		confirmation: { label: string };
		/** Shortest password the browser lets through, the same floor the server holds. */
		minLength: number;
		/** Submit label. */
		submit: string;
		/** Why the previous submission was refused, beside the field to fix. */
		issues: FormTypes.Issue[];
	}
}

/** Renders the new-password form for a validated recovery link. */
export default function ResetPasswordView(handle: Handle<ResetPasswordView.Props>) {
	return () => {
		let { title, description, token, password, confirmation, minLength, submit, issues } =
			handle.props;
		let refused = issues.some((issue) => issue.path?.[0] === "password");

		return (
			<FlowLayout title={title} description={description}>
				<Card>
					<Card.Content>
						<Form method="post" action={routes.password.reset.action.href()} issues={issues}>
							<input type="hidden" name="token" value={token} />

							<TextField
								type="password"
								name="password"
								required
								autoComplete="new-password"
								minLength={minLength}
							>
								<TextField.Label>{password.label}</TextField.Label>
								{!refused && <TextField.Description>{password.description}</TextField.Description>}
							</TextField>

							<TextField
								type="password"
								name="passwordConfirmation"
								required
								autoComplete="new-password"
								minLength={minLength}
							>
								<TextField.Label>{confirmation.label}</TextField.Label>
							</TextField>

							<Button type="submit" color="brand" mix={[is("100%")]}>
								{submit}
							</Button>
						</Form>
					</Card.Content>
				</Card>
			</FlowLayout>
		);
	};
}
