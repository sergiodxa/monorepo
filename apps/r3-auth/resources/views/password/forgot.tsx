/**
 * The form that asks for the address a recovery link should go to. One field,
 * posted back to the URL that rendered it and re-rendered server-side on a
 * malformed address, so a plain form submit is enough.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Form as FormTypes } from "@sdxc/ui";
import type { Handle } from "remix/component";

import { is } from "@sdxc/u/size";
import { Button, Card, Form, Link, TextField } from "@sdxc/ui";

import type { BotCheck as BotCheckTypes } from "~/resources/components/bot-check";

import { BotCheck } from "~/resources/components/bot-check";
import { FlowCard } from "~/resources/components/flow-card";
import FlowLayout, { FlowFooter } from "~/resources/layouts/flow";
import routes from "~/routes/web";

namespace ForgotPasswordView {
	export interface Props {
		/** Page heading. */
		title: string;
		/** Sentence under the heading, explaining what submitting does. */
		description: string;
		/** The address field's caption and hint. */
		email: { label: string; placeholder: string };
		/** What the address field starts with, so a refused submission keeps the typing. */
		value: string;
		/** The check for bots, or `null` while it is off. */
		botCheck: BotCheckTypes.Props | null;
		/** Submit label. */
		submit: string;
		/** The way back for a person who remembers another way in. */
		back: { label: string; href: string };
		/** Why the previous submission was refused, beside the field to fix. */
		issues: FormTypes.Issue[];
	}
}

/** Renders the reset-request form. */
export default function ForgotPasswordView(handle: Handle<ForgotPasswordView.Props>) {
	return () => {
		let { title, description, email, value, botCheck, submit, back, issues } = handle.props;

		return (
			<FlowLayout title={title} description={description}>
				<FlowCard>
					<Card.Content>
						<Form
							method="post"
							action={routes.password.forgot.action.href()}
							issues={issues}
							data-rmx-document=""
						>
							<TextField
								type="email"
								name="email"
								required
								placeholder={email.placeholder}
								defaultValue={value}
								autoComplete="email"
							>
								<TextField.Label>{email.label}</TextField.Label>
							</TextField>

							{botCheck && <BotCheck {...botCheck} />}

							<Button type="submit" color="brand" mix={[is("100%")]}>
								{submit}
							</Button>
						</Form>
					</Card.Content>
				</FlowCard>

				<FlowFooter>
					<Link href={back.href} color="neutral" data-rmx-document="">
						{back.label}
					</Link>
				</FlowFooter>
			</FlowLayout>
		);
	};
}
