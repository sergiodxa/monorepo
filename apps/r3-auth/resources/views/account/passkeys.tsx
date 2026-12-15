/**
 * The passkeys page: the enrol button, then one row per passkey with when it was added and
 * last used, and controls to rename or remove it. A passkey stopped after a cloned-key
 * signal is marked suspended, so its owner knows to remove it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { flex, flexCol, gap, items, justify } from "@sdxc/u/layout";
import { nowrap, text, weight } from "@sdxc/u/typography";
import { AlertDialog, Badge, Button, Card, Dialog, Form, Text, TextField } from "@sdxc/ui";
import { Empty, Table } from "@sdxc/ui/app";

import PasskeyEnrol from "~/resources/components/passkey-enrol";
import routes from "~/routes/web";

namespace PasskeysView {
	/** One passkey as the page lists it, dates already formatted for the reader. */
	export interface Row {
		id: string;
		name: string;
		addedOn: string;
		lastUsed: string;
		suspended: boolean;
		/** The removal confirmation, naming this passkey. */
		removeDescription: string;
	}

	export interface Props {
		title: string;
		description: string;
		empty: string;
		/** Why the last submission was refused, already translated. */
		error: string | null;
		/** Enrolment options the server issued, as JSON, for the enrol island. */
		enrolOptions: string;
		labels: {
			tableLabel: string;
			columns: { name: string; added: string; lastUsed: string; actions: string };
			suspended: string;
			enrol: { label: string; unsupported: string; failed: string };
			rename: { action: string; title: string; field: string; submit: string };
			remove: { action: string; title: string; submit: string };
			cancel: string;
		};
		passkeys: Row[];
	}
}

/**
 * Renders the signed-in subject's passkeys. Each rename and remove control opens a native
 * dialog whose own form posts the intent, so the page works without script except for
 * enrolment, which needs the browser's passkey API.
 */
export default function PasskeysView(handle: Handle<PasskeysView.Props>) {
	return () => {
		let { title, description, empty, error, enrolOptions, labels, passkeys } = handle.props;
		let action = routes.account.passkeys.action.href();

		return (
			<Card>
				<Card.Header>
					<Card.Title>{title}</Card.Title>
					<Card.Description>{description}</Card.Description>
				</Card.Header>

				<Card.Content mix={[flex(), flexCol(), gap(6)]}>
					{error && (
						<Text role="alert" mix={[text("sm"), fg("danger.emphasis")]}>
							{error}
						</Text>
					)}

					<PasskeyEnrol
						action={action}
						options={enrolOptions}
						label={labels.enrol.label}
						unsupported={labels.enrol.unsupported}
						failed={labels.enrol.failed}
					/>

					{passkeys.length === 0 ? (
						<Empty>
							<Empty.Description>{empty}</Empty.Description>
						</Empty>
					) : (
						<Table.Container>
							<Table aria-label={labels.tableLabel}>
								<Table.Header>
									<Table.Row>
										<Table.Column>{labels.columns.name}</Table.Column>
										<Table.Column>{labels.columns.added}</Table.Column>
										<Table.Column>{labels.columns.lastUsed}</Table.Column>
										<Table.Column align="end">{labels.columns.actions}</Table.Column>
									</Table.Row>
								</Table.Header>

								<Table.Body>
									{passkeys.map((passkey) => (
										<Table.Row key={passkey.id}>
											<Table.Cell>
												<div mix={[flex(), items("center"), gap(2)]}>
													<Text mix={[weight("medium"), fg("neutral.emphasis")]}>
														{passkey.name}
													</Text>
													{passkey.suspended && <Badge color="danger">{labels.suspended}</Badge>}
												</div>
											</Table.Cell>

											<Table.Cell mix={[nowrap()]}>
												<Text mix={[text("sm"), fg("neutral.muted")]}>{passkey.addedOn}</Text>
											</Table.Cell>

											<Table.Cell mix={[nowrap()]}>
												<Text mix={[text("sm"), fg("neutral.muted")]}>{passkey.lastUsed}</Text>
											</Table.Cell>

											<Table.Cell>
												<div mix={[flex(), justify("end"), gap(2)]}>
													<Button
														commandfor={`rename-${passkey.id}`}
														command="show-modal"
														variant="outline"
														size="sm"
													>
														{labels.rename.action}
													</Button>
													<Button
														commandfor={`remove-${passkey.id}`}
														command="show-modal"
														color="danger"
														variant="outline"
														size="sm"
													>
														{labels.remove.action}
													</Button>
												</div>

												<Dialog
													id={`rename-${passkey.id}`}
													aria-labelledby={`rename-${passkey.id}-title`}
												>
													<Form method="post" action={action} mix={[flex(), flexCol(), gap(4)]}>
														<Dialog.Header>
															<Dialog.Title id={`rename-${passkey.id}-title`}>
																{labels.rename.title}
															</Dialog.Title>
														</Dialog.Header>
														<input type="hidden" name="intent" value="rename" />
														<input type="hidden" name="passkeyId" value={passkey.id} />
														<TextField
															name="name"
															required
															maxLength={64}
															defaultValue={passkey.name}
														>
															<TextField.Label>{labels.rename.field}</TextField.Label>
														</TextField>
														<Dialog.Footer>
															<Button
																type="button"
																commandfor={`rename-${passkey.id}`}
																command="close"
																variant="outline"
															>
																{labels.cancel}
															</Button>
															<Button type="submit" color="brand">
																{labels.rename.submit}
															</Button>
														</Dialog.Footer>
													</Form>
												</Dialog>

												<AlertDialog
													id={`remove-${passkey.id}`}
													aria-labelledby={`remove-${passkey.id}-title`}
												>
													<AlertDialog.Header>
														<AlertDialog.Title id={`remove-${passkey.id}-title`}>
															{labels.remove.title}
														</AlertDialog.Title>
														<AlertDialog.Description>
															{passkey.removeDescription}
														</AlertDialog.Description>
													</AlertDialog.Header>
													<AlertDialog.Footer>
														<AlertDialog.Cancel commandfor={`remove-${passkey.id}`}>
															{labels.cancel}
														</AlertDialog.Cancel>
														<Form method="post" action={action}>
															<input type="hidden" name="intent" value="remove" />
															<input type="hidden" name="passkeyId" value={passkey.id} />
															<Button type="submit" color="danger">
																{labels.remove.submit}
															</Button>
														</Form>
													</AlertDialog.Footer>
												</AlertDialog>
											</Table.Cell>
										</Table.Row>
									))}
								</Table.Body>
							</Table>
						</Table.Container>
					)}
				</Card.Content>
			</Card>
		);
	};
}
