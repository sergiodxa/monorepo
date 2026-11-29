/**
 * Live preview for `DangerZone`: the end of a team's settings, with a transfer and a
 * deletion. Deleting the team is the big irreversible one, so its confirm asks for the
 * team's name and its button sits under the consequences; the short transfer keeps its
 * button at the row's end and opens on Cancel.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { is } from "@sdxc/u/size";
import { Confirm } from "@sdxc/ui";
import { DangerZone } from "@sdxc/ui/app/danger-zone";

/** The source the page shows, matching the markup below apart from element ids. */
const CODE = `<DangerZone>
	<DangerZone.Title>Danger zone</DangerZone.Title>
	<DangerZone.Card>
		<DangerZone.Action actionPlacement="end">
			<DangerZone.ActionTitle>Transfer ownership</DangerZone.ActionTitle>
			<DangerZone.ActionDescription>
				Make another admin the owner of Acme Ops. You stay on as an admin.
			</DangerZone.ActionDescription>
			<DangerZone.Trigger commandfor="transfer-team">Transfer…</DangerZone.Trigger>
			<Confirm id="transfer-team">
				<Confirm.Form action="/teams/acme-ops/transfer">
					<Confirm.Header>
						<Confirm.Title>Transfer Acme Ops?</Confirm.Title>
						<Confirm.Description>Ana Ruiz becomes the owner and takes over billing.</Confirm.Description>
					</Confirm.Header>
					<Confirm.Footer>
						<Confirm.Cancel>Cancel</Confirm.Cancel>
						<Confirm.Action>Transfer ownership</Confirm.Action>
					</Confirm.Footer>
				</Confirm.Form>
			</Confirm>
		</DangerZone.Action>
		<DangerZone.Action>
			<DangerZone.ActionTitle>Delete team</DangerZone.ActionTitle>
			<DangerZone.ActionDescription>Permanently delete Acme Ops for everyone.</DangerZone.ActionDescription>
			<DangerZone.Consequences>
				<li>14 monitors stop checking right away</li>
				<li>3 status pages go offline</li>
				<li>90 days of check history are deleted</li>
			</DangerZone.Consequences>
			<DangerZone.Trigger commandfor="delete-team">Delete team</DangerZone.Trigger>
			<Confirm id="delete-team">
				<Confirm.Form action="/teams/acme-ops/delete">
					<Confirm.Header>
						<Confirm.Title>Delete team?</Confirm.Title>
						<Confirm.Description>Acme Ops and everything in it are deleted. This can't be undone.</Confirm.Description>
					</Confirm.Header>
					<Confirm.Phrase value="acme-ops" name="confirmation">Type "acme-ops" to confirm</Confirm.Phrase>
					<Confirm.Footer>
						<Confirm.Cancel>Cancel</Confirm.Cancel>
						<Confirm.Action>Delete team</Confirm.Action>
					</Confirm.Footer>
				</Confirm.Form>
			</Confirm>
		</DangerZone.Action>
	</DangerZone.Card>
</DangerZone>`;

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<DangerZone mix={[is("100%")]}>
			<DangerZone.Title>Danger zone</DangerZone.Title>
			<DangerZone.Card>
				<DangerZone.Action actionPlacement="end">
					<DangerZone.ActionTitle>Transfer ownership</DangerZone.ActionTitle>
					<DangerZone.ActionDescription>
						Make another admin the owner of Acme Ops. You stay on as an admin.
					</DangerZone.ActionDescription>
					<DangerZone.Trigger commandfor="preview-danger-transfer">Transfer…</DangerZone.Trigger>
					<Confirm id="preview-danger-transfer">
						<Confirm.Form action="/examples/teams/acme-ops/transfer">
							<Confirm.Header>
								<Confirm.Title>Transfer Acme Ops?</Confirm.Title>
								<Confirm.Description>
									Ana Ruiz becomes the owner and takes over billing.
								</Confirm.Description>
							</Confirm.Header>
							<Confirm.Footer>
								<Confirm.Cancel>Cancel</Confirm.Cancel>
								<Confirm.Action>Transfer ownership</Confirm.Action>
							</Confirm.Footer>
						</Confirm.Form>
					</Confirm>
				</DangerZone.Action>
				<DangerZone.Action>
					<DangerZone.ActionTitle>Delete team</DangerZone.ActionTitle>
					<DangerZone.ActionDescription>
						Permanently delete Acme Ops for everyone.
					</DangerZone.ActionDescription>
					<DangerZone.Consequences>
						<li>14 monitors stop checking right away</li>
						<li>3 status pages go offline</li>
						<li>90 days of check history are deleted</li>
					</DangerZone.Consequences>
					<DangerZone.Trigger commandfor="preview-danger-delete">Delete team</DangerZone.Trigger>
					<Confirm id="preview-danger-delete">
						<Confirm.Form action="/examples/teams/acme-ops/delete">
							<Confirm.Header>
								<Confirm.Title>Delete team?</Confirm.Title>
								<Confirm.Description>
									Acme Ops and everything in it are deleted. This can't be undone.
								</Confirm.Description>
							</Confirm.Header>
							<Confirm.Phrase value="acme-ops" name="confirmation">
								Type "acme-ops" to confirm
							</Confirm.Phrase>
							<Confirm.Footer>
								<Confirm.Cancel>Cancel</Confirm.Cancel>
								<Confirm.Action>Delete team</Confirm.Action>
							</Confirm.Footer>
						</Confirm.Form>
					</Confirm>
				</DangerZone.Action>
			</DangerZone.Card>
		</DangerZone>
	),
};
