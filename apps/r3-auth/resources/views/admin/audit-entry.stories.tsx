/**
 * One entry of the log on its own: what a person did, a refusal, an edit by an admin, whoever has
 * no picture, and an action with no sentence.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle } from "remix/component";

import { SettingsSection } from "@sdxc/ui/app";

import type { AuditRow } from "~/app/http/view-models/audit";

import { STORY_CONTEXT } from "~/app/test/stories";
import { AuditEntry } from "~/resources/views/admin/audit-entry";
import { MENTIONS } from "~/resources/views/admin/audit-mention.stories";

const { t } = STORY_CONTEXT.intl;

/** Where an entry comes from: its address and its browser. */
export const ORIGIN = ["203.0.113.24", t("admin.audit.device", { browser: "Safari", os: "macOS" })];

/** What sets an entry apart from one by Ada about her own account. */
interface Differences extends Partial<Omit<AuditRow, "values">> {
	values?: Partial<AuditRow["values"]>;
}

/**
 * An entry of the afternoon the stories happen on.
 *
 * @param time - A time after noon, such as `3:02`.
 */
export function auditRow(
	id: string,
	action: AuditRow["action"],
	time: string,
	{ values, ...row }: Differences = {},
): AuditRow {
	let [hour, minutes] = time.split(":");

	return {
		id: `0198c1f2-66ee-7c3a-9a44-1f0d2c9b7${id}`,
		action,
		code: action ?? "",
		actor: MENTIONS.ada,
		subject: MENTIONS.ada,
		client: null,
		refused: false,
		facts: [],
		origin: ORIGIN,
		at: {
			short: `Dec 10, ${time} PM`,
			time: `${time} PM`,
			full: `December 10 at ${time} PM UTC`,
			iso: `2026-12-10T${String(12 + (Number(hour) % 12))}:${String(minutes)}:00.000Z`,
		},
		...row,
		values: {
			by: "self",
			account: "known",
			app: row.client ? "known" : "unknown",
			method: "",
			provider: "",
			role: "",
			name: "",
			scope: "",
			tool: "",
			count: 0,
			...values,
		},
	};
}

/** Entries that stand alone in the log. */
export const ENTRIES = {
	signedIn: auditRow("e60", "sign_in.completed", "3:02", {
		client: MENTIONS.reader,
		facts: [t("admin.dashboard.methods.names.pop")],
	}),
	refused: auditRow("e61", "sign_in.refused", "2:48", {
		actor: MENTIONS.stranger,
		client: MENTIONS.reader,
		refused: true,
		values: { by: "stranger", method: "pwd" },
	}),
	edited: auditRow("e62", "client.updated", "2:31", {
		subject: null,
		client: MENTIONS.reader,
		facts: [t("admin.audit.changed", { fields: "name, logo, and redirect addresses" })],
		values: { by: "admin", account: "unknown" },
	}),
	byCommand: auditRow("e63", "role.changed", "1:15", {
		actor: MENTIONS.command,
		subject: MENTIONS.grace,
		origin: [],
		values: { by: "command", role: "admin" },
	}),
	bySystem: auditRow("e64", "passkey.suspended", "1:09", {
		actor: MENTIONS.system,
		origin: [],
		values: { by: "system" },
	}),
	byDeleted: auditRow("e65", "app.disconnected", "12:40", {
		actor: MENTIONS.deletedPerson,
		subject: MENTIONS.deletedPerson,
		client: MENTIONS.deletedApp,
		origin: [],
	}),
	unknown: auditRow("e66", null, "12:22", { code: "session.transferred" }),
};

/** Entries in the card that lists them. */
function EntryList(handle: Handle<{ rows: AuditRow[] }>) {
	return () => (
		<SettingsSection save="none">
			<SettingsSection.Card role="list">
				{handle.props.rows.map((row) => (
					<AuditEntry
						key={row.id}
						row={row}
						intl={STORY_CONTEXT.intl}
						refused={t("admin.audit.refused")}
					/>
				))}
			</SettingsSection.Card>
		</SettingsSection>
	);
}

export default {
	person: () => <EntryList rows={[ENTRIES.signedIn]} />,
	refused: () => <EntryList rows={[ENTRIES.refused]} />,
	edit: () => <EntryList rows={[ENTRIES.edited]} />,
	withoutPicture: () => (
		<EntryList rows={[ENTRIES.byCommand, ENTRIES.bySystem, ENTRIES.byDeleted]} />
	),
	noSentence: () => <EntryList rows={[ENTRIES.unknown]} />,
} satisfies Stories;
