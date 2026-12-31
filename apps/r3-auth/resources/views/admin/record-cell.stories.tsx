/**
 * A record's cell beside the columns only a wide table shows: a short name, one with a badge, and
 * a name and address too long for the space.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle, RemixNode } from "remix/component";

import { Avatar, Badge, Logo } from "@sdxc/ui";
import { SettingsSection, Table } from "@sdxc/ui/app";

import { STORY_CONTEXT, STORY_PICTURE } from "~/app/test/stories";
import FallbackImage from "~/resources/components/fallback-image";
import RecordCell, { WideCell, WideColumn } from "~/resources/views/admin/record-cell";

const { t } = STORY_CONTEXT.intl;

/** The table the cell is a row of. */
function OneRowTable(handle: Handle<{ username: string; children: RemixNode }>) {
	return () => (
		<SettingsSection save="none">
			<SettingsSection.Card>
				<Table.Container>
					<Table aria-label={t("admin.subjects.title")} density="comfortable">
						<Table.Header>
							<Table.Row>
								<Table.Column>{t("admin.subjects.table.name")}</Table.Column>
								<WideColumn kind="username">{t("admin.subjects.form.username.label")}</WideColumn>
								<WideColumn kind="date">{t("admin.subjects.table.createdAt")}</WideColumn>
							</Table.Row>
						</Table.Header>
						<Table.Body>
							<Table.Row>
								{handle.props.children}
								<WideCell kind="username">{handle.props.username}</WideCell>
								<WideCell kind="date">Dec 3, 2026</WideCell>
							</Table.Row>
						</Table.Body>
					</Table>
				</Table.Container>
			</SettingsSection.Card>
		</SettingsSection>
	);
}

/** The picture before a person's name. */
function Picture() {
	return () => (
		<Avatar>
			<FallbackImage src={STORY_PICTURE} />
			<Avatar.Fallback aria-hidden="true">A</Avatar.Fallback>
		</Avatar>
	);
}

export default {
	person: () => (
		<OneRowTable username="@ada">
			<RecordCell
				href="/admin/subjects/0198c1f2-11aa-7c3a-9a44-1f0d2c9b7e01"
				name="Ada Lovelace"
				detail="ada@example.com"
				media={<Picture />}
			/>
		</OneRowTable>
	),
	withBadge: () => (
		<OneRowTable username="@auth">
			<RecordCell
				href="/admin/clients/0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e58"
				name="Auth"
				detail="https://auth.example.com/callback"
				media={
					<Logo>
						<Logo.Fallback aria-hidden="true">A</Logo.Fallback>
					</Logo>
				}
			>
				<Badge color="neutral" variant="secondary">
					{t("admin.clients.readOnly")}
				</Badge>
			</RecordCell>
		</OneRowTable>
	),
	tooLong: () => (
		<OneRowTable username="@augusta-ada-king-countess-of-lovelace">
			<RecordCell
				href="/admin/subjects/0198c1f2-11aa-7c3a-9a44-1f0d2c9b7e02"
				name="Augusta Ada King, Countess of Lovelace, Translator of the Sketch of the Analytical Engine"
				detail="augusta.ada.king.countess.of.lovelace.and.the.analytical.engine@mathematics.example.com"
				media={<Picture />}
			>
				<Badge color="brand" variant="secondary">
					{t("admin.subjects.roles.admin")}
				</Badge>
			</RecordCell>
		</OneRowTable>
	),
} satisfies Stories;
