/**
 * Numbered steps: a wait with its first step done, and steps whose content needs the whole width.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { fg } from "@sdxc/u/color";
import { vstack } from "@sdxc/u/layout";
import { maxIs } from "@sdxc/u/size";
import { TextField } from "@sdxc/ui";

import { formatMoment } from "~/app/http/view-models/two-step";
import { STORY_CONTEXT, STORY_NOW } from "~/app/test/stories";
import { CodeValue } from "~/resources/components/code-value";
import StepList, { Step } from "~/resources/components/step-list";

/** The app's own words. */
const { t } = STORY_CONTEXT.intl;

/** When the wait is over, three days after the stories' own moment. */
const OPENS_ON = formatMoment(STORY_NOW.getTime() + 3 * 24 * 60 * 60 * 1000, "en");

export default {
	waiting: () => (
		<div mix={maxIs("24rem")}>
			<StepList>
				<Step number={1} title={t("recover.waiting.confirmed")} done />
				<Step number={2} title={t("recover.waiting.wait", { date: OPENS_ON })}>
					<span mix={fg("neutral.muted")}>{t("recover.waiting.stop")}</span>
				</Step>
				<Step number={3} title={t("recover.waiting.again")}>
					<span mix={fg("neutral.muted")}>{t("recover.waiting.confirm")}</span>
				</Step>
			</StepList>
		</div>
	),
	wide: () => (
		<div mix={maxIs("24rem")}>
			<StepList>
				<Step number={1} title={t("twoStep.setup.scan")} wide>
					<div mix={vstack({ gap: 2 })}>
						<span mix={fg("neutral.muted")}>{t("twoStep.setup.key")}</span>
						<CodeValue>SAMP LEKE YSAM PLEK EYSA MPLE</CodeValue>
					</div>
				</Step>
				<Step number={2} title={<span id="step-code">{t("twoStep.setup.code")}</span>} wide>
					<TextField name="code" inputMode="numeric" aria-labelledby="step-code" />
				</Step>
			</StepList>
		</div>
	),
} satisfies Stories;
