/**
 * The mark on the way this browser signed in last, over the corner of a quiet and of a loud button.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { relative } from "@sdxc/u/layout";
import { is, maxIs } from "@sdxc/u/size";
import { Button } from "@sdxc/ui";

import { STORY_CONTEXT } from "~/app/test/stories";
import LastUsedBadge from "~/resources/components/last-used-badge";

/** The app's own words. */
const { t } = STORY_CONTEXT.intl;

export default {
	quietButton: () => (
		<Button color="neutral" variant="surface" mix={[relative(), is("100%"), maxIs("24rem")]}>
			{t("authorize.forms.github.cta")}
			<LastUsedBadge label={t("authorize.forms.lastUsed")} />
		</Button>
	),
	loudButton: () => (
		<Button color="brand" mix={[relative(), is("100%"), maxIs("24rem")]}>
			{t("authorize.forms.next")}
			<LastUsedBadge label={t("authorize.forms.lastUsed")} />
		</Button>
	),
} satisfies Stories;
