/**
 * The alert dialog that guards a deletion behind a typed name, closed and open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry } from "@remix-run/component";
import * as s from "@remix-run/data-schema";
import { vstack } from "@sdxc/u/layout";
import { is } from "@sdxc/u/size";

import { validate } from "../mixins/index.js";

import { AlertDialog } from "./alert-dialog.js";
import { Button } from "./button.js";
import { Description } from "./description.js";
import { FieldError } from "./field-error.js";
import { Input } from "./input.js";
import { Label } from "./label.js";

/** The name a person has to type back before the panel deletes anything. */
const DATABASE_NAME = "acme-production";

/** What the name field accepts. */
const DatabaseNameSchema = s
	.string()
	.refine((typed) => typed === DATABASE_NAME, `Type ${DATABASE_NAME} exactly to confirm.`);

/**
 * A deletion gated on a typed name, hydrated so the schema runs as you type; `open` presses the
 * button as the story loads.
 */
export const DeleteDatabase = clientEntry(
	import.meta.url,
	function DeleteDatabase(handle: Handle<{ open?: boolean }>) {
		return () => (
			<>
				<Button
					commandfor="delete-database"
					command="show-modal"
					color="danger"
					data-story-press={handle.props.open ? "" : undefined}
				>
					Delete database
				</Button>
				<AlertDialog id="delete-database" aria-labelledby="delete-database-title">
					<form method="dialog" mix={vstack({ gap: 5, align: "stretch" })}>
						<AlertDialog.Header>
							<AlertDialog.Title id="delete-database-title">
								Delete acme-production?
							</AlertDialog.Title>
							<AlertDialog.Description>
								This removes 14 GB across 38 tables, every read replica, and the last 30 days of
								point-in-time backups. Six services still hold credentials for it.
							</AlertDialog.Description>
						</AlertDialog.Header>
						<div mix={vstack({ gap: 2, align: "stretch" })}>
							<Label htmlFor="delete-database-name">Database name</Label>
							<Input
								id="delete-database-name"
								name="database"
								required
								autoComplete="off"
								placeholder={DATABASE_NAME}
								aria-describedby="delete-database-hint delete-database-error"
								mix={[is("100%"), validate(DatabaseNameSchema)]}
							/>
							<Description id="delete-database-hint">
								Type the name exactly, so a deletion is never one stray click.
							</Description>
							<FieldError id="delete-database-error" hidden />
						</div>
						<AlertDialog.Footer>
							<AlertDialog.Cancel commandfor="delete-database">Keep it</AlertDialog.Cancel>
							<AlertDialog.Action type="submit" color="danger">
								Delete forever
							</AlertDialog.Action>
						</AlertDialog.Footer>
					</form>
				</AlertDialog>
			</>
		);
	},
);

export default {
	typedName: () => <DeleteDatabase />,
	open: () => <DeleteDatabase open />,
} satisfies Stories;
