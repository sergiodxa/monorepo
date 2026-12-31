/**
 * The error beneath a field: one that appears when the form is sent and then follows what you type,
 * and one a rejected submission sent back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { clientEntry } from "@remix-run/component";
import * as s from "@remix-run/data-schema";
import { vstack } from "@sdxc/u/layout";
import { maxIs } from "@sdxc/u/size";

import { validate } from "../mixins/index.js";

import { Button } from "./button.js";
import { Description } from "./description.js";
import { FieldError } from "./field-error.js";
import { Input } from "./input.js";
import { Label } from "./label.js";

/** A hostname's labels, each alphanumeric with optional inner dashes, and a final suffix. */
const HOSTNAME_PATTERN = /^(?=.{4,253}$)[a-z0-9]+(?:-[a-z0-9]+)*(?:\.[a-z0-9-]+)+$/;

/** The domain field's rules, reported in the order typing meets them. */
const CustomDomain = s
	.string()
	.transform((value) => value.trim().toLowerCase())
	.refine((value) => value.length > 0, "Enter the domain your team will visit.")
	.refine(
		(value) => !value.includes("://"),
		"Enter the host on its own, with no https:// in front.",
	)
	.refine((value) => HOSTNAME_PATTERN.test(value), "Use a full hostname, like app.acme.com.");

/** A domain field hydrated so its error comes from the schema once the form is sent. */
export const DomainField = clientEntry(import.meta.url, function DomainField() {
	return () => (
		<form mix={[vstack({ gap: 5, align: "stretch" }), maxIs("24rem")]}>
			<div mix={vstack({ gap: 2, align: "stretch" })}>
				<Label htmlFor="domain">Custom domain</Label>
				<Input
					id="domain"
					name="domain"
					placeholder="app.acme.com"
					required
					aria-describedby="domain-hint domain-error"
					mix={validate(CustomDomain)}
				/>
				<Description id="domain-hint">
					Point a CNAME at edge.acme-hosting.com before you save this.
				</Description>
				<FieldError id="domain-error" hidden />
			</div>
			<Button type="submit">Save domain</Button>
		</form>
	);
});

export default {
	checkedByASchema: () => <DomainField />,
	fromASubmission: () => (
		<div mix={[vstack({ gap: 2, align: "stretch" }), maxIs("24rem")]}>
			<Label htmlFor="subdomain">Workspace subdomain</Label>
			<Input
				id="subdomain"
				name="subdomain"
				defaultValue="acme"
				aria-invalid="true"
				aria-describedby="subdomain-error"
			/>
			<FieldError id="subdomain-error">That subdomain is already taken.</FieldError>
		</div>
	),
} satisfies Stories;
