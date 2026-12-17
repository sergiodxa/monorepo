/**
 * Connecting an authenticator app: the QR code to scan, the key for an app that cannot scan
 * it, and the code that proves the app has it. The sign-in and the account page share it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Form as FormTypes } from "@sdxc/ui";
import type { Handle } from "remix/component";

import { ChevronDownIcon } from "@sdxc/icons";
import { QrCode } from "@sdxc/qr/ui";
import { bg, border, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { flex, flexCol, gap, grow, items, justify } from "@sdxc/u/layout";
import { is, maxIs, mbs, minIs, pb, pi } from "@sdxc/u/size";
import { hover, when } from "@sdxc/u/state";
import { Button, Form, Link } from "@sdxc/ui";

import type { TwoStepSetup } from "~/app/services/two-step";

import CodeField from "~/resources/components/code-field";
import { CodeValue } from "~/resources/components/code-value";
import CopyButton from "~/resources/components/copy-button";
import StepList, { Step } from "~/resources/components/step-list";

/** The code input's id, which the second step's title is the label of. */
const CODE_ID = "two-step-code";

export namespace TwoStepSetupForm {
	export interface Labels {
		/** The first step's instruction. */
		scan: string;
		/** The QR code's accessible name. */
		qr: string;
		/** Opens the key, for an app that cannot scan. */
		manual: string;
		/** What the key is, over it. */
		key: string;
		/** Opens the authenticator app on this same device. */
		open: string;
		copy: string;
		copied: string;
		/** The second step's instruction, which labels the code field. */
		code: string;
		submit: string;
	}

	export interface Props {
		action: FormTypes.Props["action"];
		setup: TwoStepSetup;
		/** Why the last code was refused, or `null`. */
		error: string | null;
		/** Whether the steps sit side by side when their card is wide. */
		beside?: boolean;
		labels: Labels;
	}
}

/** Renders the two steps: add the account to the app, then type the code it shows. */
export default function TwoStepSetupForm(handle: Handle<TwoStepSetupForm.Props>) {
	return () => {
		let { action, setup, error, beside, labels } = handle.props;

		return (
			<StepList beside={beside}>
				<Step number={1} title={labels.scan} wide>
					<div mix={[flex(), flexCol(), items("center"), gap(3)]}>
						<QrCode
							path={setup.qr}
							label={labels.qr}
							size="11rem"
							mix={[rounded("lg"), border({ color: "neutral", width: 1 }), maxIs("100%")]}
						/>
						<details mix={[is("100%"), when("&[open] > summary > svg", raw({ rotate: "180deg" }))]}>
							<summary
								mix={[
									flex(),
									items("center"),
									justify("center"),
									gap(1),
									fg("neutral.muted"),
									hover(fg("neutral.emphasis")),
									raw({ cursor: "pointer", listStyle: "none" }),
									when("&::-webkit-details-marker", raw({ display: "none" })),
								]}
							>
								{labels.manual}
								<ChevronDownIcon size={16} aria-hidden="true" />
							</summary>
							<div mix={[flex(), flexCol(), gap(2), mbs(3)]}>
								<span mix={[fg("neutral.muted")]}>{labels.key}</span>
								<div
									mix={[
										flex(),
										items("center"),
										gap(2),
										pi("0.75rem", "0.25rem"),
										pb(1),
										rounded("md"),
										border({ color: "neutral", width: 1 }),
										bg("neutral.tint"),
									]}
								>
									<span mix={[grow(), minIs(0)]}>
										<CodeValue>{setup.key}</CodeValue>
									</span>
									<CopyButton
										value={setup.key.replaceAll(" ", "")}
										label={labels.copy}
										copiedLabel={labels.copied}
									/>
								</div>
								<Link href={setup.uri} color="neutral">
									{labels.open}
								</Link>
							</div>
						</details>
					</div>
				</Step>

				<Step number={2} title={<label htmlFor={CODE_ID}>{labels.code}</label>} wide>
					<Form
						method="post"
						action={action}
						data-rmx-document=""
						mix={[flex(), flexCol(), gap(4)]}
					>
						<CodeField id={CODE_ID} error={error} focusOnLoad={error !== null} />
						<Button type="submit" color="brand" mix={[is("100%")]}>
							{labels.submit}
						</Button>
					</Form>
				</Step>
			</StepList>
		);
	};
}
