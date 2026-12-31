/**
 * The end of a team's settings: a short transfer with its button at the row's end, and a deletion
 * that lists its consequences and asks for the team's name.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { is } from "@sdxc/u/size";

import { Confirm } from "../components/confirm.js";

import { DangerZone } from "./danger-zone.js";

export default {
	teamSettings: () => (
		<DangerZone mix={[is("100%")]}>
			<DangerZone.Title>Danger zone</DangerZone.Title>
			<DangerZone.Card>
				<DangerZone.Action actionPlacement="end">
					<DangerZone.ActionTitle>Transfer ownership</DangerZone.ActionTitle>
					<DangerZone.ActionDescription>
						Make another admin the owner of Acme Ops. You stay on as an admin.
					</DangerZone.ActionDescription>
					<DangerZone.Trigger commandfor="danger-transfer">Transfer…</DangerZone.Trigger>
					<Confirm id="danger-transfer">
						<Confirm.Form action="/teams/acme-ops/transfer">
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
					<DangerZone.Trigger commandfor="danger-delete">Delete team</DangerZone.Trigger>
					<Confirm id="danger-delete">
						<Confirm.Form action="/teams/acme-ops/delete">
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
} satisfies Stories;
