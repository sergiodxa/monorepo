/**
 * The OAuth 2.0 Form Post Response Mode page: a self-submitting form that POSTs the
 * authorization response parameters to the relying party's redirect URI, and, for a browser
 * that runs no script, a sign-in step whose button sends the same form.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Handle } from "remix/component";

import { is } from "@sdxc/u/size";
import { Button } from "@sdxc/ui";

import DocumentLayout from "~/resources/layouts/document";
import FlowLayout from "~/resources/layouts/flow";

/**
 * The one line of script this page carries: submitting the form as soon as it renders.
 *
 * Kept as a plain string, it renders as a text node and satisfies the "no HTML
 * strings" rule while still performing the Form Post Response Mode auto-submit.
 */
const SUBMIT_SCRIPT = "document.forms[0].submit()";

/** `id` of the form, which the button names from outside it. */
const FORM_ID = "authorization-response";

namespace FormPostView {
	export interface Setup {
		/** The request's document assets. */
		assets: DocumentAssets;
		/** The relying party's registered redirect URI, already validated by the caller. */
		action: string;
		/** The authorization response parameters, posted as hidden fields. */
		params: Record<string, string>;
		/** Label of the fallback button, translated by the caller. */
		submitLabel: string;
		/** Sentence explaining the fallback, shown in the no-script case. */
		noscriptMessage: string;
		/** Document title and the fallback's heading, translated by the caller. */
		title: string;
		/** The response's CSP nonce, which admits the inline submit script. */
		nonce: string;
	}
}

/**
 * Renders the auto-submitting authorization response form.
 *
 * The stylesheets load only where script is off: a pending stylesheet holds back the script
 * after it, so the answer reaches the app without waiting for one.
 */
export default function FormPostView(handle: Handle<FormPostView.Setup>) {
	return () => {
		let { assets, action, params, submitLabel, noscriptMessage, title, nonce } = handle.props;
		let fields = Object.entries(params);

		return (
			<DocumentLayout
				assets={{ ...assets, stylesheets: [] }}
				title={title}
				clientRuntime={false}
				head={
					<noscript>
						{assets.stylesheets.map((href) => (
							<link key={href} rel="stylesheet" href={href} />
						))}
					</noscript>
				}
			>
				<form id={FORM_ID} method="post" action={action}>
					{fields.map(([name, value]) => (
						<input key={name} type="hidden" name={name} value={value} />
					))}
				</form>
				<script nonce={nonce}>{SUBMIT_SCRIPT}</script>
				<noscript>
					<FlowLayout title={title} description={noscriptMessage}>
						<Button type="submit" form={FORM_ID} color="brand" mix={[is("100%")]}>
							{submitLabel}
						</Button>
					</FlowLayout>
				</noscript>
			</DocumentLayout>
		);
	};
}
