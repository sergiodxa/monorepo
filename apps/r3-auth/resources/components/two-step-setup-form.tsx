/**
 * Connecting an authenticator app: the QR code to scan, the key for an app that cannot scan
 * it, and the code that proves the app has it. The sign-in and the account page share it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Form as FormTypes } from "@sdxc/ui";
import type { Handle } from "remix/component";

import { QrCode } from "@sdxc/qr/ui";
import { fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { flex, flexCol, flexWrap, gap, items, justify } from "@sdxc/u/layout";
import { is, m, maxIs } from "@sdxc/u/size";
import { balance, text, textAlign } from "@sdxc/u/typography";
import { Button, Form, Link, Text } from "@sdxc/ui";
import { css } from "remix/component";

import type { TwoStepSetup } from "~/app/services/two-step";

import CodeField from "~/resources/components/code-field";
import CopyButton from "~/resources/components/copy-button";

export namespace TwoStepSetupForm {
	export interface Labels {
		/** What to do with the QR code. */
		scan: string;
		/** The QR code's accessible name. */
		qr: string;
		/** Opens the key, for an app that cannot scan. */
		manual: string;
		/** What to do with the key. */
		key: string;
		/** Opens the authenticator app on this same device. */
		open: string;
		copy: string;
		copied: string;
		/** Caption of the code field. */
		code: string;
		submit: string;
	}

	export interface Props {
		action: FormTypes.Props["action"];
		setup: TwoStepSetup;
		/** Why the last code was refused, or `null`. */
		error: string | null;
		labels: Labels;
	}
}

/** Renders both halves in one column. */
export default function TwoStepSetupForm(handle: Handle<TwoStepSetupForm.Props>) {
	return () => {
		let { action, setup, error, labels } = handle.props;

		return (
			<div mix={[flex(), flexCol(), gap(5)]}>
				<div mix={[flex(), flexCol(), items("center"), gap(3)]}>
					<Text mix={[m(0), text("sm"), textAlign("center"), balance()]}>{labels.scan}</Text>
					<QrCode
						path={setup.qr}
						label={labels.qr}
						size="13rem"
						mix={[rounded("lg"), maxIs("100%")]}
					/>
					<details mix={[is("100%"), text("sm")]}>
						<summary mix={[fg("neutral.muted"), textAlign("center"), css({ cursor: "pointer" })]}>
							{labels.manual}
						</summary>
						<div
							mix={[
								flex(),
								flexCol(),
								items("center"),
								gap(3),
								css({ marginBlockStart: "0.75rem" }),
							]}
						>
							<Text mix={[m(0), text("sm"), fg("neutral.muted"), textAlign("center"), balance()]}>
								{labels.key}
							</Text>
							<code mix={[textAlign("center"), css({ overflowWrap: "anywhere" })]}>
								{setup.key}
							</code>
							<div mix={[flex(), flexWrap("wrap"), items("center"), justify("center"), gap(4)]}>
								<CopyButton
									value={setup.key.replaceAll(" ", "")}
									label={labels.copy}
									copiedLabel={labels.copied}
								/>
								<Link href={setup.uri}>{labels.open}</Link>
							</div>
						</div>
					</details>
				</div>

				<Form method="post" action={action} data-rmx-document="" mix={[flex(), flexCol(), gap(4)]}>
					<CodeField
						id="two-step-code"
						label={labels.code}
						error={error}
						focusOnLoad={error !== null}
					/>
					<Button type="submit" color="brand" mix={[is("100%")]}>
						{labels.submit}
					</Button>
				</Form>
			</div>
		);
	};
}
