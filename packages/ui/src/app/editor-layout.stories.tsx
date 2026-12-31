/**
 * A blog post open in an editor: its status and Publish in the bar, its properties beside the
 * writing column, or behind Settings on a phone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { fg } from "@sdxc/u/color";
import { vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { leading, text, weight } from "@sdxc/u/typography";

import { Button } from "../components/button.js";
import { Input } from "../components/input.js";
import { Label } from "../components/label.js";
import { LinkButton } from "../components/link-button.js";
import { Select } from "../components/select.js";
import { StoryPage } from "../test/story-page.js";

import { EditorLayout } from "./editor-layout.js";
import { SaveStatus } from "./save-status.js";

export default {
	blogPost: () => (
		<StoryPage>
			{" "}
			<EditorLayout>
				<EditorLayout.Bar>
					<EditorLayout.Back href="#posts" aria-label="Posts" />
					<EditorLayout.Title>Designing a calmer editor</EditorLayout.Title>
					<EditorLayout.Actions>
						<SaveStatus
							id="editor-status"
							editedAt="2026-11-01T14:29:00Z"
							locale="en"
							form="editor-form"
							labels={{
								saving: "Saving…",
								saved: "Saved",
								failed: "Failed",
								retry: "Retry",
								edited: "Edited {time}",
							}}
						/>
						<EditorLayout.SettingsToggle>Settings</EditorLayout.SettingsToggle>
						<LinkButton href="#preview" variant="ghost" color="neutral" size="sm">
							Preview
						</LinkButton>
						<Button type="submit" form="editor-form" size="sm">
							Publish
						</Button>
					</EditorLayout.Actions>
				</EditorLayout.Bar>
				<EditorLayout.Sidebar>
					<EditorLayout.SidebarHeader closeLabel="Close settings">
						Post settings
					</EditorLayout.SidebarHeader>
					<EditorLayout.SidebarBody>
						<div mix={[vstack({ gap: 2, align: "stretch" })]}>
							<Label htmlFor="editor-visibility">Visibility</Label>
							<Select id="editor-visibility" name="visibility" form="editor-form">
								<Select.Option value="public" selected>
									Public
								</Select.Option>
								<Select.Option value="members">Members only</Select.Option>
								<Select.Option value="private">Private</Select.Option>
							</Select>
						</div>
						<div mix={[vstack({ gap: 2, align: "stretch" })]}>
							<Label htmlFor="editor-slug">Slug</Label>
							<Input
								id="editor-slug"
								name="slug"
								form="editor-form"
								defaultValue="designing-a-calmer-editor"
							/>
						</div>
						<div mix={[vstack({ gap: 2, align: "stretch" })]}>
							<Label htmlFor="editor-tags">Tags</Label>
							<Input
								id="editor-tags"
								name="tags"
								form="editor-form"
								defaultValue="design, writing"
							/>
						</div>
					</EditorLayout.SidebarBody>
				</EditorLayout.Sidebar>
				<EditorLayout.Main>
					<form
						id="editor-form"
						method="post"
						action="/posts/calmer-editor"
						mix={[vstack({ gap: 4, align: "stretch" })]}
					>
						<h2 mix={[m(0), text("2xl"), weight("semibold"), fg("neutral.emphasis")]}>
							Designing a calmer editor
						</h2>
						<p mix={[m(0), leading("relaxed"), fg("neutral")]}>
							An editor earns trust by saying less. Saving happens on its own and says so quietly in
							the corner; publishing is the one loud button, and it stays disabled until there is
							something new to publish.
						</p>
						<p mix={[m(0), leading("relaxed"), fg("neutral")]}>
							Everything about the post that is not the post — its slug, its tags, who can read it —
							lives in the sidebar, out of the way of the words.
						</p>
					</form>
				</EditorLayout.Main>
			</EditorLayout>
		</StoryPage>
	),
} satisfies Stories;
