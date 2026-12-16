/**
 * The second step's form: the authenticator app's code, or a recovery code in its place, with
 * the way from each to the other and the way on for a lost app.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { flex, flexCol, gap } from "@sdxc/u/layout";
import { is } from "@sdxc/u/size";
import { Button, Card, Form, Link, TextField } from "@sdxc/ui";

import CodeField from "~/resources/components/code-field";
import OtherAccount from "~/resources/components/other-account";
import FlowLayout, { FlowFooter } from "~/resources/layouts/flow";
import routes from "~/routes/web";

namespace TwoStepView {
	export interface Props {
		/** The app waiting for this sign-in. */
		app: { name: string; logoUrl: string | null };
		title: string;
		description: string;
		/** Whether a recovery code is asked for, instead of the app's code. */
		recovery: boolean;
		/** Why the last code was refused, or `null`. */
		error: string | null;
		labels: {
			code: string;
			submit: string;
			useRecovery: string;
			useApp: string;
			lost: string;
			otherAccount: string;
		};
	}
}

/** Renders the form and the ways around it. */
export default function TwoStepView(handle: Handle<TwoStepView.Props>) {
	return () => {
		let { app, title, description, recovery, error, labels } = handle.props;
		let query = recovery ? { searchParams: { method: "recovery" } } : undefined;

		return (
			<FlowLayout app={app} title={title} description={description}>
				<Card>
					<Card.Content>
						<Form
							method="post"
							action={routes.twoStep.action.href(null, query)}
							issues={recovery && error ? [{ message: error, path: ["code"] }] : []}
							data-rmx-document=""
							mix={[flex(), flexCol(), gap(4)]}
						>
							{recovery ? (
								<TextField
									name="code"
									required
									autoComplete="off"
									autoCapitalize="none"
									spellCheck={false}
									placeholder="abcde-fghij"
									// oxlint-disable-next-line jsx-a11y/no-autofocus -- The page exists to take this one code.
									autoFocus
								>
									<TextField.Label>{labels.code}</TextField.Label>
								</TextField>
							) : (
								<CodeField id="two-step-code" label={labels.code} error={error} focusOnLoad />
							)}
							<Button type="submit" color="brand" mix={[is("100%")]}>
								{labels.submit}
							</Button>
						</Form>
					</Card.Content>
				</Card>

				<FlowFooter>
					{recovery ? (
						<Link href={routes.twoStep.index.href()} color="neutral">
							{labels.useApp}
						</Link>
					) : (
						<Link
							href={routes.twoStep.index.href(null, { searchParams: { method: "recovery" } })}
							color="neutral"
						>
							{labels.useRecovery}
						</Link>
					)}
					<Link href={routes.twoStepReset.index.href()} color="neutral">
						{labels.lost}
					</Link>
					<OtherAccount>{labels.otherAccount}</OtherAccount>
				</FlowFooter>
			</FlowLayout>
		);
	};
}
