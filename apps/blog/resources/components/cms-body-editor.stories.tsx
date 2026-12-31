/**
 * The rich-text body of the CMS: a post with every block, empty with its placeholder, refused, and
 * with the link and image fields open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { editorDocument } from "~/app/services/editor-document";
import { CMSPane, POST_BODY } from "~/app/test/stories-cms";
import { CmsBodyEditor } from "~/resources/components/cms-body-editor";

/** The document the server hands the editor for a post with one of everything. */
const DOCUMENT = editorDocument(POST_BODY) ?? "";

const EMPTY_DOCUMENT = editorDocument("") ?? "";

const FIELD = {
	name: "content_document",
	label: "Content",
	placeholder: "Start writing, or type / for blocks…",
};

export default {
	post: () => (
		<CMSPane>
			<CmsBodyEditor {...FIELD} document={DOCUMENT} />
		</CMSPane>
	),
	empty: () => (
		<CMSPane>
			<CmsBodyEditor {...FIELD} document={EMPTY_DOCUMENT} minHeight="8rem" />
		</CMSPane>
	),
	invalid: () => (
		<CMSPane>
			<CmsBodyEditor {...FIELD} document={EMPTY_DOCUMENT} minHeight="8rem" invalid />
		</CMSPane>
	),
	linkField: () => (
		<CMSPane>
			<div data-story-press="[commandfor=cms-body-link], [popovertarget=cms-body-link]">
				<CmsBodyEditor {...FIELD} document={DOCUMENT} />
			</div>
		</CMSPane>
	),
	imageField: () => (
		<CMSPane>
			<div data-story-press="[commandfor=cms-body-image], [popovertarget=cms-body-image]">
				<CmsBodyEditor {...FIELD} document={DOCUMENT} />
			</div>
		</CMSPane>
	),
} satisfies Stories;
