/**
 * The copy button beside a value: quiet inside a list, and raised where the page exists to hand the
 * value over. Press either to see it confirm.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { hstack } from "@sdxc/u/layout";

import { STORY_CONTEXT } from "~/app/test/stories";
import { CodeValue } from "~/resources/components/code-value";
import CopyButton from "~/resources/components/copy-button";

/** The app's own words. */
const { t } = STORY_CONTEXT.intl;

/** The value both stories copy. */
const VALUE = "0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e55";

/** The props both stories share. */
const BUTTON = { value: VALUE, label: t("twoStep.copy"), copiedLabel: t("twoStep.copied") };

export default {
	quiet: () => (
		<div mix={hstack({ gap: 2, align: "center" })}>
			<CodeValue>{VALUE}</CodeValue>
			<CopyButton {...BUTTON} />
		</div>
	),
	raised: () => (
		<div mix={hstack({ gap: 4, align: "center" })}>
			<CodeValue>{VALUE}</CodeValue>
			<CopyButton {...BUTTON} raised />
		</div>
	),
} satisfies Stories;
