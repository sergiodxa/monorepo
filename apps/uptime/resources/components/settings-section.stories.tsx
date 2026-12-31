/**
 * A group of settings: with a header and a footer, with help only, and in the danger tone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { Button, Input, Text } from "@sdxc/ui";

import Field from "~/resources/components/field";
import FormPage from "~/resources/components/form-page";
import SettingsSection from "~/resources/components/settings-section";

export default {
	usual: () => (
		<FormPage>
			<SettingsSection title="Basics" description="What this monitor watches.">
				<SettingsSection.Card>
					<SettingsSection.Header title="Name" description="How the team tells it apart." />
					<SettingsSection.Body>
						<Field label="Monitor Name">
							<Input name="name" defaultValue="Home page" />
						</Field>
						<Field label="URL to Monitor">
							<Input name="url" defaultValue="https://acme.example.com" />
						</Field>
					</SettingsSection.Body>
					<SettingsSection.Footer>
						<Button variant="outline">Cancel</Button>
						<Button>Save Changes</Button>
					</SettingsSection.Footer>
				</SettingsSection.Card>
			</SettingsSection>
		</FormPage>
	),
	danger: () => (
		<FormPage>
			<SettingsSection
				title="Danger zone"
				description="Actions here cannot be undone."
				tone="danger"
			>
				<SettingsSection.Card tone="danger">
					<SettingsSection.Header title="Delete monitor" tone="danger" />
					<SettingsSection.Body>
						<Text>Deleting this monitor removes its checks for good.</Text>
					</SettingsSection.Body>
					<SettingsSection.Footer tone="danger">
						<Button color="danger">Delete monitor</Button>
					</SettingsSection.Footer>
				</SettingsSection.Card>
			</SettingsSection>
		</FormPage>
	),
} satisfies Stories;
