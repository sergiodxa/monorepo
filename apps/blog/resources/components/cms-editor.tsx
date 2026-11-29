/**
 * The CMS's document editor: the editor frame with the back arrow, the post's title, its save
 * status, a View link and the save button in the bar, the writing column, and a settings
 * sidebar. Every post kind's editor lays itself out the same way, so they share this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "remix/component";

import { EditorLayout } from "@sdxc/ui/app/editor-layout";

export namespace CmsEditor {
	export interface Props {
		/** The `id` of the post's form, which ⌘S submits. */
		form: string;
		/** The list the back arrow returns to, and its name. */
		back: { href: string; label: string };
		title: RemixNode;
		/** The save status, drawn first in the bar's actions. */
		status?: RemixNode;
		/** The link to the post on the site, before the save button. */
		preview?: RemixNode;
		/** The save button. */
		primary: RemixNode;
		/** The post's properties, in the settings sidebar. */
		sidebar: RemixNode;
		/** The narrow screen's button that opens the sidebar, such as "Settings". */
		settingsLabel: string;
		/** The sheet's heading on a narrow screen, such as "Article settings". */
		sidebarTitle: string;
		/** Places the editor in the page around it, such as pulling it over the app's gutter. */
		mix?: TagProps<"div">["mix"];
		/** The writing column. */
		children?: RemixNode;
	}
}

/**
 * Lays a post's editor out from the editor frame's parts, in the order every CMS editor uses.
 *
 * @example
 * <CmsEditor form="article-form" back={{ href: "/cms/articles", label: "Articles" }} title="Draft" primary={<Button>Save</Button>} sidebar={<Fields />} settingsLabel="Settings" sidebarTitle="Article settings"><WritingColumn … /></CmsEditor>
 */
export function CmsEditor(handle: Handle<CmsEditor.Props>) {
	return () => {
		let {
			form,
			back,
			title,
			status,
			preview,
			primary,
			sidebar,
			settingsLabel,
			sidebarTitle,
			mix,
			children,
		} = handle.props;
		return (
			<EditorLayout form={form} mix={mix}>
				<EditorLayout.Bar>
					<EditorLayout.Back href={back.href} aria-label={back.label} />
					<EditorLayout.Title>{title}</EditorLayout.Title>
					<EditorLayout.Actions>
						{status}
						<EditorLayout.SettingsToggle>{settingsLabel}</EditorLayout.SettingsToggle>
						{preview}
						{primary}
					</EditorLayout.Actions>
				</EditorLayout.Bar>
				<EditorLayout.Main>{children}</EditorLayout.Main>
				<EditorLayout.Sidebar>
					<EditorLayout.SidebarHeader closeLabel="Close settings">
						{sidebarTitle}
					</EditorLayout.SidebarHeader>
					<EditorLayout.SidebarBody>{sidebar}</EditorLayout.SidebarBody>
				</EditorLayout.Sidebar>
			</EditorLayout>
		);
	};
}
