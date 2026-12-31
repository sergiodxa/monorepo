/**
 * One help page around its body: the trail to it, its title and the plan it needs, the
 * publisher, and where to go next or ask when the page did not help.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle, RemixNode } from "remix/component";

import { Trans } from "@sdxc/i18n/ui";
import { mf } from "@sdxc/microformats/ui";
import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { m } from "@sdxc/u/size";
import { text, textDecoration } from "@sdxc/u/typography";
import { Callout } from "@sdxc/ui";
import { DocsPageHeader, NextSteps, PlanNotice } from "@sdxc/ui/docs";

import type { LandingTranslate } from "~/resources/components/marketing/landing-translate";
import type { DocPage } from "~/resources/docs/registry";

import { SUPPORT_FROM_PARAM } from "~/app/http/fields";
import { PUBLISHER } from "~/config/site";
import {
	docHref,
	findDocPage,
	pageDescription,
	pageLink,
	pageTitle,
	sectionTitle,
} from "~/resources/docs/registry";
import { docsProse } from "~/resources/layouts/docs";
import routes from "~/routes/web";

/** The support form, told which help page the reader was on when they gave up. */
function supportHref(slug: string): string {
	return `${routes.support.index.href()}?${new URLSearchParams({ [SUPPORT_FROM_PARAM]: slug })}`;
}

/** The fixed sentence under a gated page's title, its plan names linked to the plan table. */
function PlanRequirement(handle: Handle<{ intl: I18n; plan: "paid" | "premium" }>) {
	return () => (
		<PlanNotice>
			<Trans
				intl={handle.props.intl}
				i18nKey={`docs.page.${handle.props.plan}`}
				components={{ link: <a href={docHref("plans")}>{""}</a> }}
			/>
		</PlanNotice>
	);
}

namespace PageEnd {
	export interface Props {
		t: LandingTranslate;
		intl: I18n;
		page: DocPage;
	}
}

/**
 * Where every help page's article ends: a person to write to, then the hand-picked pages
 * that follow from this one, so the last thing in the article is a way forward.
 */
function PageEnd(handle: Handle<PageEnd.Props>) {
	return () => {
		let { intl, page, t } = handle.props;
		let next = page.next.filter((slug) => findDocPage(slug)).map((slug) => pageLink(t, slug));

		return (
			<div data-slot="docs-page-end" mix={[raw({ display: "grid", gap: "2.5rem" })]}>
				<Callout kind="note">
					<Callout.Title>{t("docs.page.stuck.title")}</Callout.Title>
					<p>
						<Trans
							intl={intl}
							i18nKey="docs.page.stuck.body"
							components={{ link: <a href={supportHref(page.slug)}>{""}</a> }}
						/>
					</p>
				</Callout>

				{next.length > 0 ? (
					<NextSteps aria-labelledby="up-next">
						<NextSteps.Title id="up-next" level={2}>
							{t("docs.page.next")}
						</NextSteps.Title>
						<NextSteps.List>
							{next.map((link) => (
								<NextSteps.Item key={link.href}>
									<NextSteps.Link href={link.href}>
										<NextSteps.LinkTitle>{link.title}</NextSteps.LinkTitle>
										<NextSteps.Description>{link.description}</NextSteps.Description>
									</NextSteps.Link>
								</NextSteps.Item>
							))}
						</NextSteps.List>
					</NextSteps>
				) : null}
			</div>
		);
	};
}

export namespace HelpPage {
	export interface Props {
		t: LandingTranslate;
		intl: I18n;
		locale: string;
		page: DocPage;
		/** The page's own body. */
		children: RemixNode;
	}
}

/** Renders the page around the body handed to it, in whichever language that body is written. */
export default function HelpPage(handle: Handle<HelpPage.Props>) {
	return () => {
		let { children, intl, locale, page, t } = handle.props;
		let title = pageTitle(t, page.slug);
		let description = pageDescription(t, page.slug);
		let path = docHref(page.slug);

		return (
			<article mix={[mf("h-entry"), docsProse()]} lang={locale}>
				<DocsPageHeader mix={[raw({ marginBlockEnd: "0.75rem" })]}>
					<DocsPageHeader.Crumbs aria-label={t("docs.nav.crumbs")}>
						<DocsPageHeader.Crumb href={routes.docs.index.href()}>
							{t("docs.eyebrow")}
						</DocsPageHeader.Crumb>
						<DocsPageHeader.Crumb>{sectionTitle(t, page.section)}</DocsPageHeader.Crumb>
						<DocsPageHeader.Crumb current>{title}</DocsPageHeader.Crumb>
					</DocsPageHeader.Crumbs>
					<DocsPageHeader.Title>
						<a
							href={path}
							mix={[mf("p-name", "u-url", "u-uid"), fg("neutral.emphasis"), textDecoration("none")]}
						>
							{title}
						</a>
					</DocsPageHeader.Title>
					<DocsPageHeader.Description>
						<span mix={[mf("p-summary")]}>{description}</span>
					</DocsPageHeader.Description>
					{page.plan ? <PlanRequirement intl={intl} plan={page.plan} /> : null}
				</DocsPageHeader>
				<p mix={[mf("p-author", "h-card"), m(0), text("sm"), fg("neutral.muted")]}>
					<a
						href={PUBLISHER.url}
						rel="author"
						mix={[mf("p-name", "u-url", "u-uid"), fg("neutral.muted")]}
					>
						{t("landing.footer.publisher")}
					</a>
					<data mix={[mf("u-photo")]} value={PUBLISHER.photo} />
				</p>
				<div mix={[mf("e-content"), docsProse()]}>{children}</div>
				<PageEnd t={t} intl={intl} page={page} />
			</article>
		);
	};
}
