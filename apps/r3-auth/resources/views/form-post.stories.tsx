/**
 * The page that posts an answer to an app, as someone without JavaScript sees it. With JavaScript it
 * is blank and gone at once, so the story holds it in a frame that runs no script.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle } from "remix/component";

import { css, unsafeHTML } from "remix/component";
import { renderToString } from "remix/component/server";

import { STORY_ASSETS, STORY_CONTEXT, StoryPage } from "~/app/test/stories";
import FormPostView from "~/resources/views/form-post";

const { t } = STORY_CONTEXT.intl;

/** Where the stories server puts the app's stylesheets, which the framed page links itself. */
const STORIES_STYLESHEET = "/styles.css";

/** The whole page, as the browser receives it. */
const PAGE = await renderToString(
	<FormPostView
		assets={{ ...STORY_ASSETS, stylesheets: [STORIES_STYLESHEET] }}
		action="https://reader.example.com/callback"
		params={{ code: "sample-code", state: "sample-state" }}
		title={t("authorize.formPost.title")}
		submitLabel={t("authorize.formPost.submit")}
		noscriptMessage={t("authorize.formPost.noscript")}
		nonce=""
	/>,
);

/** Fills the window with a page. The empty sandbox keeps its script and its form from running. */
function WithoutScript(handle: Handle<{ page: string; title: string }>) {
	return () => (
		<iframe
			sandbox=""
			srcDoc={unsafeHTML(handle.props.page)}
			title={handle.props.title}
			mix={css({
				display: "block",
				inlineSize: "100%",
				blockSize: "100dvh",
				border: 0,
			})}
		/>
	);
}

export default {
	withoutScript: () => (
		<StoryPage>
			<WithoutScript page={PAGE} title={t("authorize.formPost.title")} />
		</StoryPage>
	),
} satisfies Stories;
