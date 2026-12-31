/**
 * A project's build overrides in an open section that can go back to its defaults, and a question
 * closed until it is pressed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, on } from "@remix-run/component";
import { ChevronDownIcon } from "@sdxc/icons";
import { grow, vstack } from "@sdxc/u/layout";
import { m, maxIs } from "@sdxc/u/size";

import { Button } from "./button.js";
import { Description } from "./description.js";
import { Disclosure } from "./disclosure.js";
import { Input } from "./input.js";
import { Label } from "./label.js";
import { Switch } from "./switch.js";

/** What a build runs with before anyone overrides it. */
const BUILD_DEFAULTS = { command: "npm run build", output: "dist", install: "npm ci" };

/** The overrides, in the order the section lists them. */
const FIELDS = [
	{ key: "command", id: "build-command", label: "Build command" },
	{ key: "output", id: "build-output", label: "Output directory" },
	{ key: "install", id: "build-install", label: "Install command" },
] as const;

/** Build overrides hydrated so the section can go back to its defaults. */
export const BuildSettings = clientEntry(import.meta.url, function BuildSettings(handle: Handle) {
	let settings = { ...BUILD_DEFAULTS };

	return () => (
		<Disclosure open mix={maxIs("28rem")}>
			<Disclosure.Trigger>
				<Disclosure.Header mix={grow()}>Advanced build settings</Disclosure.Header>
				<ChevronDownIcon data-slot="icon" aria-hidden="true" />
			</Disclosure.Trigger>
			<Disclosure.Panel>
				<div mix={vstack({ gap: 3, align: "stretch" })}>
					<Description>
						Overrides apply to this project only. Leave them alone to keep the detected defaults.
					</Description>
					{FIELDS.map((field) => (
						<div key={field.key} mix={vstack({ gap: 1, align: "stretch" })}>
							<Label htmlFor={field.id}>{field.label}</Label>
							<Input
								id={field.id}
								name={field.key}
								value={settings[field.key]}
								mix={on<HTMLInputElement, "input">("input", (event) => {
									settings[field.key] = event.currentTarget.value;
									void handle.update();
								})}
							/>
						</div>
					))}
					<Switch name="buildCache" defaultChecked>
						Reuse the build cache between deploys
					</Switch>
					<Button
						variant="outline"
						color="neutral"
						size="sm"
						mix={on<HTMLButtonElement, "click">("click", () => {
							settings = { ...BUILD_DEFAULTS };
							void handle.update();
						})}
					>
						Reset to defaults
					</Button>
				</div>
			</Disclosure.Panel>
		</Disclosure>
	);
});

export default {
	openWithAForm: () => <BuildSettings />,
	closed: () => (
		<Disclosure mix={maxIs("28rem")}>
			<Disclosure.Trigger>
				<Disclosure.Header mix={grow()}>How long does shipping take?</Disclosure.Header>
				<ChevronDownIcon data-slot="icon" aria-hidden="true" />
			</Disclosure.Trigger>
			<Disclosure.Panel>
				<p mix={m(0)}>
					Orders leave the Acme warehouse within two business days and arrive in three to five.
				</p>
			</Disclosure.Panel>
		</Disclosure>
	),
} satisfies Stories;
