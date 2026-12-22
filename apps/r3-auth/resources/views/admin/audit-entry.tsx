/**
 * An audit entry that stands alone, as a line of the list: who did what to whom, a quiet line under
 * it for when, how and from where, and a badge when it was refused. Its picture and its sentence are
 * also what a visit is made of.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { Trans } from "@sdxc/i18n/ui";
import { CircleQuestionMarkIcon, ServerIcon, TerminalIcon, UserXIcon } from "@sdxc/icons";
import { raw } from "@sdxc/u/general";
import { Avatar, Badge, Logo } from "@sdxc/ui";
import { SettingsSection } from "@sdxc/ui/app";

import type { AuditMention as Mention, AuditRow } from "~/app/http/view-models/audit";

import FallbackImage from "~/resources/components/fallback-image";
import { AuditMention } from "~/resources/views/admin/audit-mention";

/** The icon of an actor with no picture. */
const ACTOR_ICONS = {
	command: TerminalIcon,
	system: ServerIcon,
	stranger: CircleQuestionMarkIcon,
	deletedPerson: UserXIcon,
} as const;

/** Who did it, at a glance: their picture, or an icon for whoever has none. */
export function ActorPicture(handle: Handle<{ actor: Mention }>) {
	return () => {
		let { actor } = handle.props;
		if (actor.kind === "person") {
			return (
				<Avatar>
					<FallbackImage src={actor.picture} />
					<Avatar.Fallback aria-hidden="true">{actor.letter}</Avatar.Fallback>
				</Avatar>
			);
		}
		if (actor.kind === "app" || actor.kind === "deletedApp") return null;
		let Icon = ACTOR_ICONS[actor.kind];
		return (
			<Logo>
				<Logo.Fallback>
					<Icon size={18} aria-hidden="true" />
				</Logo.Fallback>
			</Logo>
		);
	};
}

/** What an entry says, around links to whoever and whatever it names. */
export function AuditSentence(
	handle: Handle<{
		row: AuditRow;
		intl: I18n<any>;
		/** Leaves out who did it, for an entry under somebody's name. */
		anonymous?: boolean;
	}>,
) {
	return () => {
		let { row, intl, anonymous = false } = handle.props;
		if (!row.action) return row.code;
		return (
			<Trans
				intl={intl}
				i18nKey={`admin.audit.sentences.${row.action}`}
				values={row.values}
				components={{
					actor: <AuditMention mention={anonymous ? null : row.actor} />,
					subject: <AuditMention mention={row.subject} />,
					client: <AuditMention mention={row.client} />,
				}}
			/>
		);
	};
}

/** One entry as a row of the list. */
export function AuditEntry(handle: Handle<{ row: AuditRow; intl: I18n<any>; refused: string }>) {
	return () => {
		let { row, intl, refused } = handle.props;
		return (
			<SettingsSection.Row layout="action" role="listitem">
				<SettingsSection.Media>
					<ActorPicture actor={row.actor} />
				</SettingsSection.Media>
				<SettingsSection.Label mix={[raw({ overflowWrap: "anywhere", fontWeight: "normal" })]}>
					<AuditSentence row={row} intl={intl} />
				</SettingsSection.Label>
				<SettingsSection.Help mix={[raw({ overflowWrap: "anywhere" })]}>
					<time dateTime={row.at.iso} title={row.at.full}>
						{row.at.short}
					</time>
					{[...row.facts, ...row.origin].map((fact) => ` · ${fact}`)}
				</SettingsSection.Help>
				{row.refused && (
					<SettingsSection.Control>
						<Badge color="danger" variant="secondary">
							{refused}
						</Badge>
					</SettingsSection.Control>
				)}
			</SettingsSection.Row>
		);
	};
}
