/**
 * Stories for a guide's page: as a reader opens it, after they rate it, and for a feature with a
 * condition to use it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { Guide } from "~/app/test/stories-public";
import { STORY_T, STORY_DOC_LIST, DocsPage } from "~/app/test/stories-public";
import DocsArticleView, {
	DocsArticleEnd,
	DocsArticleFeedback,
} from "~/resources/views/docs/article";

const GUIDE = STORY_DOC_LIST[1]!;

const SOURCE = `You need a URL anyone on the internet can open: your homepage, an API endpoint or a health-check route.

## Create the monitor

1. Open <ui>HTTP Monitors</ui> in the sidebar and click <ui>Create Monitor</ui>.
2. Fill in <ui>URL to Monitor</ui> with the full address.

> [!NOTE]
> Every check runs from the one region you pick.

## Check it works

\`\`\`bash
curl -I https://example.com
\`\`\`
`;

export default {
	Guide: () => (
		<DocsPage
			activePath={GUIDE.path}
			section={GUIDE.frontmatter.section.title}
			footer={<DocsArticleFeedback path={GUIDE.path} sent={false} t={STORY_T} />}
			pageEnd={<DocsArticleEnd path={GUIDE.path} next={STORY_DOC_LIST.slice(2, 5)} t={STORY_T} />}
		>
			<DocsArticleView
				frontmatter={GUIDE.frontmatter}
				path={GUIDE.path}
				url={`https://uptime.sergiodxa.com${GUIDE.path}`}
				feedbackSent={false}
				t={STORY_T}
			>
				<Guide source={SOURCE} />
			</DocsArticleView>
		</DocsPage>
	),
	"Feedback sent": () => (
		<DocsPage
			activePath={GUIDE.path}
			section={GUIDE.frontmatter.section.title}
			footer={<DocsArticleFeedback path={GUIDE.path} sent={true} t={STORY_T} />}
			pageEnd={<DocsArticleEnd path={GUIDE.path} next={STORY_DOC_LIST.slice(2, 5)} t={STORY_T} />}
		>
			<DocsArticleView
				frontmatter={GUIDE.frontmatter}
				path={GUIDE.path}
				url={`https://uptime.sergiodxa.com${GUIDE.path}`}
				feedbackSent={true}
				t={STORY_T}
			>
				<Guide source={SOURCE} />
			</DocsArticleView>
		</DocsPage>
	),
	"With a notice": () => (
		<DocsPage
			activePath={GUIDE.path}
			section={GUIDE.frontmatter.section.title}
			footer={<DocsArticleFeedback path={GUIDE.path} sent={false} t={STORY_T} />}
			pageEnd={<DocsArticleEnd path={GUIDE.path} next={STORY_DOC_LIST.slice(2, 5)} t={STORY_T} />}
		>
			<DocsArticleView
				frontmatter={{
					...GUIDE.frontmatter,
					notice: "Browser flows are billed by the run, apart from your subscription.",
				}}
				path={GUIDE.path}
				url={`https://uptime.sergiodxa.com${GUIDE.path}`}
				feedbackSent={false}
				t={STORY_T}
			>
				<Guide source={SOURCE} />
			</DocsArticleView>
		</DocsPage>
	),
} satisfies Stories;
