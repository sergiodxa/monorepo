/**
 * Stories of one folder's page: with posts, empty, reporting what an action did and unknown,
 * with the menus and the prompt that change it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle } from "remix/component";

import type { UserStore } from "~/app/models/user-store";
import type { FolderPage as FolderPageView } from "~/resources/views/reading/folder";

import {
	STORY_INTL,
	STORY_MIDDLE,
	STORY_PLACEMENT,
	STORY_SIDEBAR,
	StoryApp,
	StoryPress,
	storyEntries,
} from "~/app/test/stories";
import { STORY_ITEMS } from "~/app/test/story-library";
import FolderPage, { FolderActions, FolderNotFound } from "~/resources/views/reading/folder";
import routes from "~/routes/web";

export const frames = STORY_SIDEBAR;

/** The folder most stories open. */
const FOLDER: UserStore.Folder = { id: "folder_news", title: "News" };

/** One named as long as a reader is let write. */
const LONG_FOLDER: UserStore.Folder = {
	id: "folder_long",
	title: "Local newspapers, council minutes and everything else from the harbor towns",
};

namespace Folder {
	export interface Props extends Partial<FolderPageView.Props> {
		/** The control pressed once the page is up. */
		press?: string;
	}
}

/** The folder's whole page, as its controller assembles it. */
function Folder(handle: Handle<Folder.Props>) {
	return () => {
		let { press, folder = FOLDER, changes = true, ...page } = handle.props;
		let actions = changes && <FolderActions intl={STORY_INTL} folder={folder} />;
		return (
			<StoryApp
				heading={folder.title}
				path={routes.folder.href({ folder: folder.id })}
				actions={press ? <StoryPress selector={press}>{actions}</StoryPress> : actions}
			>
				<FolderPage
					intl={STORY_INTL}
					entries={storyEntries(STORY_ITEMS.filter((item) => item.id !== "item_kettle"))}
					placement={STORY_PLACEMENT}
					saving
					note={null}
					isStale={false}
					{...page}
					folder={folder}
					changes={changes}
				/>
			</StoryApp>
		);
	};
}

export default {
	folder: () => <Folder />,
	middlePage: () => <Folder placement={STORY_MIDDLE} />,
	empty: () => <Folder entries={[]} />,
	longName: () => <Folder folder={LONG_FOLDER} />,
	created: () => (
		<Folder entries={[]} note={{ message: STORY_INTL.t("folders.created"), color: "success" }} />
	),
	nameTaken: () => (
		<Folder note={{ message: STORY_INTL.t("folders.duplicate"), color: "warning" }} />
	),
	staleLink: () => <Folder isStale />,
	rename: () => <Folder press={`[commandfor="rename-${FOLDER.id}"]`} />,
	newFolder: () => <Folder press={`[commandfor="new-folder-${FOLDER.id}"]`} />,
	remove: () => <Folder press={`[commandfor="delete-folder-${FOLDER.id}"]`} />,
	supportVisit: () => <Folder changes={false} saving={false} />,
	notFound: () => (
		<StoryApp heading={STORY_INTL.t("folders.notFound.title")}>
			<FolderNotFound intl={STORY_INTL} />
		</StoryApp>
	),
} satisfies Stories;
