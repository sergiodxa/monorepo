/**
 * The two parts of proving an inbox in the middle of something else: the button that mails a
 * code, then the field for it with the button to send another. Both post to the page they are on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { flex, flexCol, gap } from "@sdxc/u/layout";
import { is } from "@sdxc/u/size";
import { Button, Card, Form } from "@sdxc/ui";

import CodeField from "~/resources/components/code-field";
import { FlowCard } from "~/resources/components/flow-card";

export namespace MailedCodeForm {
	export interface Props {
		/** Where both forms post, with `intent` set to `send` or `verify`. */
		action: string;
		/** Whether a code is on its way, so the page asks for it. */
		sent: boolean;
		/** Why the last code was refused, or `null`. */
		error: string | null;
		labels: {
			send: string;
			/** The button for another code, or `null` while the one sent is the only one to use. */
			resend: string | null;
			code: string;
			digits: string[];
			submit: string;
		};
	}
}

/** The button that mails a code, loud as the first step and quiet as a second try. */
function SendCode(handle: Handle<{ action: string; again?: boolean; children: string }>) {
	return () => {
		let { action, again = false, children } = handle.props;
		return (
			<Form method="post" action={action} data-rmx-document="">
				<input type="hidden" name="intent" value="send" />
				<Button
					type="submit"
					color={again ? "neutral" : "brand"}
					variant={again ? "ghost" : "solid"}
					mix={[is("100%")]}
				>
					{children}
				</Button>
			</Form>
		);
	};
}

/** Renders the send button, or the field once a code was sent. */
export function MailedCodeForm(handle: Handle<MailedCodeForm.Props>) {
	return () => {
		let { action, sent, error, labels } = handle.props;
		if (!sent) return <SendCode action={action}>{labels.send}</SendCode>;

		return (
			<FlowCard>
				<Card.Content mix={[flex(), flexCol(), gap(2)]}>
					<Form
						method="post"
						action={action}
						data-rmx-document=""
						mix={[flex(), flexCol(), gap(4)]}
					>
						<input type="hidden" name="intent" value="verify" />
						<CodeField
							id="mailed-code"
							label={labels.code}
							digits={labels.digits}
							error={error}
							focusOnLoad
						/>
						<Button type="submit" color="brand" mix={[is("100%")]}>
							{labels.submit}
						</Button>
					</Form>
					{labels.resend && (
						<SendCode action={action} again>
							{labels.resend}
						</SendCode>
					)}
				</Card.Content>
			</FlowCard>
		);
	};
}
