/**
 * Plinth's post page, shaped by what the post is: an article or tutorial with a display
 * headline, an outline rail and its series; a note; a link that leads out; a glossary term
 * set as a definition. Every post ends on its neighbours and the posts related to it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { ArrowUpRightIcon } from "@sdxc/icons";
import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { leading, weight } from "@sdxc/u/typography";
import { Breadcrumbs, LinkButton, Pager } from "@sdxc/ui";
import { ArticleLayout, AuthorCard, linkHost, PostByline, TagList } from "@sdxc/ui/blog";

import type { DemoBlogContext, DemoBlogPostView } from "~/resources/views/demo-blogs";

import { TAGS_PAGE } from "~/resources/views/demo-blogs";
import { PostBody } from "~/resources/views/demo-blogs/parts";
import {
	Container,
	HEAVY_RULE,
	IndexList,
	inkPager,
	Module,
	monoLabel,
	RailList,
	SeriesBox,
	SubscribeBlock,
	TypeCode,
} from "~/resources/views/demo-blogs/plinth/parts";

/** The column a post's prose reads in, about 70 characters of the reading face. */
const ARTICLE_MEASURE = "44rem";

namespace PostPage {
	export interface Props {
		view: DemoBlogPostView;
		context: DemoBlogContext;
	}
}

/**
 * One post: a breadcrumb, the header for its kind across the page, then the prose beside a
 * rail holding an article's outline, or a term's siblings; a narrow page folds the outline
 * into a sticky bar above the prose.
 */
export function PostPage(handle: Handle<PostPage.Props>) {
	return () => {
		let { context, view } = handle.props;
		let { post, toc } = view.article;
		let layout = context.site.kinds[post.kind]?.layout ?? "article";
		let terms = context.posts.filter(
			(other) => other.kind === post.kind && other.path !== post.path,
		);

		return (
			<Container block="2rem 5rem">
				<Breadcrumbs aria-label="Breadcrumb" mix={[raw({ marginBlockEnd: "1.5rem" })]}>
					<Breadcrumbs.List>
						<Breadcrumbs.Item>
							<Breadcrumbs.Link href={context.href()}>Index</Breadcrumbs.Link>
						</Breadcrumbs.Item>
						<Breadcrumbs.Item>
							<Breadcrumbs.Link href={`${context.href()}?type=${post.kind}`}>
								{context.site.kinds[post.kind]?.label ?? post.kind}
							</Breadcrumbs.Link>
						</Breadcrumbs.Item>
					</Breadcrumbs.List>
				</Breadcrumbs>

				<ArticleLayout measure={ARTICLE_MEASURE} outline={layout === "article" ? toc : []}>
					<ArticleLayout.Header span="full">
						<PostHeader view={view} context={context} />
					</ArticleLayout.Header>
					<ArticleLayout.Bar>Contents</ArticleLayout.Bar>
					<ArticleLayout.Body>
						<div mix={[vstack({ gap: 8, align: "stretch" })]}>
							{view.series.length > 0 ? (
								<SeriesBox
									name={post.series ?? ""}
									parts={view.series}
									context={context}
									current={post.path}
								/>
							) : null}
							<PostBody document={view.article.document} />
						</div>
					</ArticleLayout.Body>
					<ArticleLayout.Footer>
						<PostFooter view={view} context={context} />
					</ArticleLayout.Footer>
					<ArticleLayout.Rail>
						<ArticleLayout.Outline />
						{layout === "term" && terms.length > 0 ? (
							<Module title="More terms">
								<RailList posts={terms} context={context} />
							</Module>
						) : null}
					</ArticleLayout.Rail>
				</ArticleLayout>
			</Container>
		);
	};
}

/** The post's title block, shaped by its kind: a definition for a term, a way out for a link. */
function PostHeader(handle: Handle<PostPage.Props>) {
	return () => {
		let { context, view } = handle.props;
		let { post } = view.article;
		let kind = context.site.kinds[post.kind];
		let layout = kind?.layout ?? "article";
		let size =
			layout === "article"
				? "clamp(2.5rem, 1.5rem + 4.4vw, 5.5rem)"
				: "clamp(2rem, 1.4rem + 2.6vw, 3.75rem)";
		return (
			<div
				data-slot="plinth-post-header"
				mix={[
					vstack({ gap: 5, align: "stretch" }),
					raw({ paddingBlockEnd: "2rem", borderBlockEnd: HEAVY_RULE }),
				]}
			>
				<div mix={[hstack({ gap: 3, align: "center" }), raw({ flexWrap: "wrap" })]}>
					<TypeCode kind={post.kind} href={`${context.href()}?type=${post.kind}`} />
					<PostByline dateStyle="long" mix={[monoLabel()]}>
						<PostByline.Facts>
							<PostByline.Date date={post.date} />
							{post.updated === undefined ? null : <PostByline.Updated date={post.updated} />}
							{layout === "term" ? null : <PostByline.Minutes minutes={post.minutes} />}
						</PostByline.Facts>
					</PostByline>
				</div>
				<h1
					mix={[
						m(0),
						raw({ fontSize: size, maxInlineSize: "20ch" }),
						leading(0.98),
						fg("neutral.emphasis"),
					]}
				>
					{post.title}
				</h1>
				{layout === "term" ? (
					<p
						data-slot="plinth-definition"
						mix={[
							m(0),
							raw({
								maxInlineSize: "46rem",
								padding: "1.25rem 1.5rem",
								fontSize: "clamp(1.125rem, 1rem + 0.6vw, 1.5rem)",
								backgroundColor: "var(--ui-color-brand-400)",
								color: "var(--ui-color-neutral-950)",
							}),
							leading("snug"),
							weight("medium"),
						]}
					>
						{post.description}
					</p>
				) : (
					<p
						mix={[
							m(0),
							raw({
								maxInlineSize: "42rem",
								fontSize: "clamp(1.0625rem, 1rem + 0.4vw, 1.3125rem)",
							}),
							leading("relaxed"),
							fg("neutral"),
						]}
					>
						{post.description}
					</p>
				)}
				{layout === "bookmark" && post.url !== undefined ? (
					<div mix={[hstack({ gap: 3, align: "center" }), raw({ flexWrap: "wrap" })]}>
						<LinkButton href={post.url} rel="noreferrer" color="brand" data-slot="plinth-visit">
							Visit {linkHost(post.url)}
							<ArrowUpRightIcon size={16} aria-hidden="true" />
						</LinkButton>
						<span mix={[monoLabel(), fg("neutral.muted"), raw({ overflowWrap: "anywhere" })]}>
							{post.url}
						</span>
					</div>
				) : null}
			</div>
		);
	};
}

/** The end of a post: its topics, the author, the one sign-up, its neighbours and related rows. */
function PostFooter(handle: Handle<PostPage.Props>) {
	return () => {
		let { context, view } = handle.props;
		let { post } = view.article;
		let layout = context.site.kinds[post.kind]?.layout ?? "article";
		let { author } = context.site;
		return (
			<div mix={[vstack({ gap: 8, align: "stretch" })]}>
				<TagList
					aria-label="Topics"
					prefix=""
					mix={[
						raw({
							"--ui-tag-list-gap": "0.5rem",
							"--ui-tag-list-link-fg": "var(--ui-neutral-fg-emphasis)",
							"--ui-tag-list-link-font-family": "var(--ui-font-mono)",
							"--ui-tag-list-link-font-size": "0.75rem",
							"--ui-tag-list-link-text-transform": "uppercase",
							"--ui-tag-list-link-border": "1.5px solid var(--ui-neutral-fg-emphasis)",
							"--ui-tag-list-link-radius": "0",
							"--ui-tag-list-link-padding": "0.25rem 0.625rem",
						}),
					]}
				>
					{post.tags.map((tag) => (
						<TagList.Tag key={tag} href={context.href(`${TAGS_PAGE}/${tag}`)}>
							{tag}
						</TagList.Tag>
					))}
				</TagList>
				{layout === "article" ? (
					<AuthorCard
						mix={[
							raw({
								"--ui-author-card-rule-color": "var(--ui-neutral-fg-emphasis)",
								"--ui-author-card-rule-width": "3px",
								paddingBlockStart: "1.5rem",
							}),
						]}
					>
						<AuthorCard.Portrait initials={author.initials} />
						<AuthorCard.Details>
							<AuthorCard.Name>{author.name}</AuthorCard.Name>
							<AuthorCard.Bio>{author.bio}</AuthorCard.Bio>
						</AuthorCard.Details>
					</AuthorCard>
				) : null}
				{layout === "article" ? <SubscribeBlock context={context} /> : null}
				<Pager
					aria-label="More entries"
					mix={[inkPager(), raw({ "--ui-pager-link-inline-size": "100%" })]}
				>
					{view.older ? (
						<Pager.Previous href={context.href(view.older.path)}>
							<Pager.Caption>{`Older · ${context.site.kinds[view.older.kind]?.singular ?? view.older.kind}`}</Pager.Caption>
							<Pager.Label>{view.older.title}</Pager.Label>
						</Pager.Previous>
					) : null}
					{view.newer ? (
						<Pager.Next href={context.href(view.newer.path)}>
							<Pager.Caption>{`Newer · ${context.site.kinds[view.newer.kind]?.singular ?? view.newer.kind}`}</Pager.Caption>
							<Pager.Label>{view.newer.title}</Pager.Label>
						</Pager.Next>
					) : null}
				</Pager>
				{view.related.length > 0 ? (
					<section
						aria-labelledby="plinth-read-next"
						data-slot="plinth-read-next"
						mix={[vstack({ gap: 3, align: "stretch" })]}
					>
						<h2
							id="plinth-read-next"
							mix={[m(0), raw({ fontSize: "1.5rem" }), fg("neutral.emphasis")]}
						>
							Read next
						</h2>
						<IndexList posts={view.related} context={context} years={false} level={3} />
					</section>
				) : null}
			</div>
		);
	};
}
