/**
 * What someone may do in an app: the two general permissions, and an app's own long ones.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { maxIs } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";

import { STORY_CONTEXT } from "~/app/test/stories";
import { PermissionList } from "~/resources/components/permission-list";

/** The app's own words. */
const { t } = STORY_CONTEXT.intl;

export default {
	general: () => (
		<div mix={text("sm")}>
			<PermissionList
				permissions={[t("appScopes.view", { app: "Reader" }), t("appScopes.change.label")]}
			/>
		</div>
	),
	long: () => (
		<div mix={[text("sm"), maxIs("20rem")]}>
			<PermissionList
				permissions={[
					"See the sites you follow and every post you saved",
					"Follow and stop following sites, including the ones a team you belong to shares",
					"Mark posts as read",
				]}
			/>
		</div>
	),
} satisfies Stories;
