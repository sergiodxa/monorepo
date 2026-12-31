/**
 * Whoever and whatever an entry names, one to a line: with a page, deleted, and without one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import type { AuditMention as Mention } from "~/app/http/view-models/audit";

import { STORY_CONTEXT, STORY_PICTURE } from "~/app/test/stories";
import { AuditMention } from "~/resources/views/admin/audit-mention";

const { t } = STORY_CONTEXT.intl;

/** One of each kind of mention an entry can make. */
export const MENTIONS = {
	ada: {
		kind: "person",
		name: "Ada Lovelace",
		href: "/admin/subjects/0198c1f2-11aa-7c3a-9a44-1f0d2c9b7e01",
		picture: STORY_PICTURE,
		letter: "A",
	},
	grace: {
		kind: "person",
		name: "Grace Hopper",
		href: "/admin/subjects/0198c1f2-11aa-7c3a-9a44-1f0d2c9b7e02",
		picture: STORY_PICTURE,
		letter: "G",
	},
	reader: {
		kind: "app",
		name: "Reader",
		href: "/admin/clients/0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e55",
	},
	deletedPerson: {
		kind: "deletedPerson",
		label: t("admin.audit.deleted.mention"),
		number: "482-019-7736",
		href: "/admin/subjects/0198c1f2-11aa-7c3a-9a44-1f0d2c9b7e09/audit",
	},
	deletedApp: {
		kind: "deletedApp",
		label: t("admin.audit.deleted.mention"),
		name: "Uptime",
		href: "/admin/clients/0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e57/audit",
	},
	command: { kind: "command", label: t("admin.audit.actors.command") },
	system: { kind: "system", label: t("admin.audit.actors.system") },
	stranger: { kind: "stranger", label: t("admin.audit.actors.stranger") },
} satisfies Record<string, Mention>;

export default {
	everyKind: () => (
		<div>
			{Object.entries(MENTIONS).map(([kind, mention]) => (
				<div key={kind}>
					<AuditMention mention={mention} />
				</div>
			))}
		</div>
	),
} satisfies Stories;
