/**
 * The bare input under its label: filled, invalid, read-only and disabled, and the types and focus
 * colors it takes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { vstack } from "@sdxc/u/layout";
import { maxIs } from "@sdxc/u/size";

import { Description } from "./description.js";
import { FieldError } from "./field-error.js";
import { Input } from "./input.js";
import { Label } from "./label.js";

export default {
	states: () => (
		<div mix={[vstack({ gap: 5, align: "stretch" }), maxIs("24rem")]}>
			<div mix={vstack({ gap: 2, align: "stretch" })}>
				<Label htmlFor="repo-name">Repository name</Label>
				<Input
					id="repo-name"
					name="repoName"
					defaultValue="edge-router"
					required
					autoComplete="off"
					aria-describedby="repo-name-hint"
				/>
				<Description id="repo-name-hint">github.com/acme/edge-router</Description>
			</div>
			<div mix={vstack({ gap: 2, align: "stretch" })}>
				<Label htmlFor="repo-owner">Owner</Label>
				<Input
					id="repo-owner"
					name="repoOwner"
					defaultValue="acme"
					aria-invalid="true"
					aria-describedby="repo-owner-error"
				/>
				<FieldError id="repo-owner-error">You do not have permission to create here.</FieldError>
			</div>
			<div mix={vstack({ gap: 2, align: "stretch" })}>
				<Label htmlFor="repo-id">Repository ID</Label>
				<Input id="repo-id" name="repoId" readOnly value="R_kgDOKp2f1w" />
			</div>
			<div mix={vstack({ gap: 2, align: "stretch" })}>
				<Label htmlFor="repo-template">Template</Label>
				<Input
					id="repo-template"
					name="repoTemplate"
					disabled
					value="None available on this plan"
				/>
			</div>
		</div>
	),
	types: () => (
		<div mix={[vstack({ gap: 3, align: "stretch" }), maxIs("24rem")]}>
			<Input
				type="search"
				name="q"
				aria-label="Search projects"
				color="brand"
				placeholder="Search Acme projects…"
			/>
			<Input
				type="password"
				name="password"
				aria-label="Password"
				autoComplete="off"
				defaultValue="correct horse"
			/>
			<Input type="date" name="due" aria-label="Due date" defaultValue="2026-09-15" />
			<Input type="file" name="avatar" aria-label="Avatar" />
		</div>
	),
} satisfies Stories;
