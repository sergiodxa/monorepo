/**
 * A list to choose from: nothing chosen yet, a language and a time zone, and a choice the server
 * refused. Click the field to search it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import type { ChoiceField as ChoiceFieldTypes } from "~/resources/components/choice-field";

import { localeChoices, timeZoneGroups } from "~/app/services/regional-preferences";
import { STORY_CONTEXT, STORY_NOW } from "~/app/test/stories";
import { ChoiceField } from "~/resources/components/choice-field";

/** The app's own words. */
const { t } = STORY_CONTEXT.intl;

/** The language field of the profile form. */
const LANGUAGE: ChoiceFieldTypes.Props = {
	name: "locale",
	label: t("profile.edit.form.locale.label"),
	description: t("profile.edit.form.locale.description"),
	value: "",
	placeholder: t("profile.edit.form.choose"),
	empty: t("profile.edit.form.noMatch"),
	options: localeChoices("en"),
	error: null,
};

/** The time zone field of the profile form, whose entries are grouped by continent. */
const TIME_ZONE: ChoiceFieldTypes.Props = {
	...LANGUAGE,
	name: "timezone",
	label: t("profile.edit.form.timezone.label"),
	description: t("profile.edit.form.timezone.description"),
	options: timeZoneGroups("en", STORY_NOW.getTime()),
};

export default {
	empty: () => <ChoiceField {...LANGUAGE} />,
	language: () => <ChoiceField {...LANGUAGE} value="es-AR" />,
	timeZone: () => <ChoiceField {...TIME_ZONE} value="America/Argentina/Buenos_Aires" />,
	refused: () => <ChoiceField {...LANGUAGE} error={t("profile.edit.errors.locale")} />,
} satisfies Stories;
