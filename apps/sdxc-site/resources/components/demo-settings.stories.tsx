/**
 * A block of a demo app's settings: rows beside and above their controls, a form with its save
 * button, and a section with nothing but its heading.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { Button, Input, Switch } from "@sdxc/ui";

import { StoryBlock } from "~/app/test/stories";
import { DemoSettingRow, DemoSettingsSection } from "~/resources/components/demo-settings";

export default {
	form: () => (
		<StoryBlock>
			<DemoSettingsSection
				title="Publication"
				description="What a reader sees above every post."
				save="explicit"
				form={{ action: "#save", method: "post" }}
				saveLabel="Save changes"
			>
				<DemoSettingRow label="Name" htmlFor="story-name">
					<Input id="story-name" defaultValue="Plinth" />
				</DemoSettingRow>
				<DemoSettingRow
					label="Tagline"
					description="One sentence under the name, short enough to fit beside it on a wide screen."
					htmlFor="story-tagline"
					layout="stacked"
				>
					<Input id="story-tagline" defaultValue="Notes on building things that last" />
				</DemoSettingRow>
			</DemoSettingsSection>
		</StoryBlock>
	),
	switches: () => (
		<StoryBlock>
			<DemoSettingsSection
				title="Email"
				save="instant"
				actions={
					<Button size="sm" variant="outline" color="neutral">
						Send a test
					</Button>
				}
			>
				<DemoSettingRow
					label="Weekly summary"
					labelId="story-weekly"
					description="Sent every Monday morning with what changed since the last one."
				>
					<Switch aria-labelledby="story-weekly" defaultChecked />
				</DemoSettingRow>
				<DemoSettingRow label="Replies" labelId="story-replies">
					<Switch aria-labelledby="story-replies" />
				</DemoSettingRow>
			</DemoSettingsSection>
		</StoryBlock>
	),
} satisfies Stories;
