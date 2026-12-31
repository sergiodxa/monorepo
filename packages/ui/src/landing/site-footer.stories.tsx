/**
 * The foot of a site: a full one with a newsletter, link columns, social links and a large
 * wordmark, and a small one with a mark and the legal line.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";
import { MailIcon, MessagesSquareIcon, RssIcon } from "@sdxc/icons";
import { visuallyHidden } from "@sdxc/u/a11y";

import { Button } from "../components/button.js";
import { Input } from "../components/input.js";
import { StoryPage } from "../test/story-page.js";

import { SiteFooter } from "./site-footer.js";

/** The link columns, each a title and its labels. */
const COLUMNS = [
	{
		title: "Product",
		links: ["Metering", "Pricing engine", "Invoicing", "Customer portal", "Changelog"],
	},
	{ title: "Developers", links: ["Quickstart", "API reference", "Webhooks", "Status"] },
	{ title: "Company", links: ["About", "Customers", "Careers", "Contact sales"] },
	{ title: "Resources", links: ["Blog", "Guides", "Billing glossary"] },
	{ title: "Legal", links: ["Terms", "Privacy", "DPA", "Subprocessors"] },
] as const;

/** The home link with the company's logo. */
function KeelHome() {
	return () => (
		<a
			href="/"
			aria-label="Keel home"
			mix={css({
				display: "inline-flex",
				alignItems: "center",
				gap: "0.5rem",
				fontSize: "1.125rem",
				fontWeight: "600",
				color: "inherit",
				textDecoration: "none",
			})}
		>
			<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
				<rect width="24" height="24" rx="6" fill="var(--ui-brand-bg-solid)" />
				<path d="M7 6v12M7 12l9-6M7 12l9 6" stroke="white" stroke-width="2.5" fill="none" />
			</svg>
			Keel
		</a>
	);
}

export default {
	everyPart: () => (
		<StoryPage>
			<SiteFooter>
				<SiteFooter.Label>Footer</SiteFooter.Label>
				<SiteFooter.Brand>
					<SiteFooter.Mark>
						<KeelHome />
					</SiteFooter.Mark>
					<SiteFooter.Tagline>
						Usage-based billing for API companies, from the first metered event to the paid invoice.
					</SiteFooter.Tagline>
					<SiteFooter.Newsletter>
						<form
							action="/newsletter"
							method="post"
							mix={css({ display: "flex", flexWrap: "wrap", gap: "0.5rem", alignItems: "center" })}
						>
							<label mix={css({ display: "flex", flex: "1 1 12rem", minInlineSize: "0" })}>
								<span mix={visuallyHidden()}>Email address</span>
								<Input
									type="email"
									name="email"
									placeholder="you@company.com"
									required
									mix={css({ flex: "1", minInlineSize: "0" })}
								/>
							</label>
							<Button type="submit" color="neutral">
								Subscribe
							</Button>
						</form>
					</SiteFooter.Newsletter>
				</SiteFooter.Brand>
				<SiteFooter.Columns>
					{COLUMNS.map((column) => (
						<SiteFooter.Column key={column.title}>
							<SiteFooter.ColumnTitle>{column.title}</SiteFooter.ColumnTitle>
							<SiteFooter.ColumnList>
								{column.links.map((label) => (
									<SiteFooter.ColumnLink
										key={label}
										href={`/${label.toLowerCase().replaceAll(" ", "-")}`}
									>
										{label}
									</SiteFooter.ColumnLink>
								))}
							</SiteFooter.ColumnList>
						</SiteFooter.Column>
					))}
				</SiteFooter.Columns>
				<SiteFooter.Bottom>
					<SiteFooter.Legal>
						<p>© 2026 Keel, Inc.</p>
						<a href="/privacy">Privacy</a>
						<a href="/terms">Terms</a>
						<a href="/cookies">Cookies</a>
					</SiteFooter.Legal>
					<SiteFooter.Social>
						<a href="/community" aria-label="Community forum">
							<MessagesSquareIcon />
						</a>
						<a href="/feed" aria-label="RSS feed">
							<RssIcon />
						</a>
						<a href="/contact" aria-label="Email us">
							<MailIcon />
						</a>
					</SiteFooter.Social>
				</SiteFooter.Bottom>
				<SiteFooter.Wordmark>
					<svg viewBox="0 0 400 110">
						<text
							x="200"
							y="100"
							text-anchor="middle"
							font-size="140"
							font-weight="700"
							letter-spacing="-8"
							fill="currentColor"
						>
							keel
						</text>
					</svg>
				</SiteFooter.Wordmark>
			</SiteFooter>
		</StoryPage>
	),
	small: () => (
		<StoryPage>
			<SiteFooter>
				<SiteFooter.Label>Footer</SiteFooter.Label>
				<SiteFooter.Brand>
					<SiteFooter.Mark>
						<KeelHome />
					</SiteFooter.Mark>
				</SiteFooter.Brand>
				<SiteFooter.Bottom>
					<SiteFooter.Legal>
						<p>© 2026 Keel, Inc.</p>
						<a href="/privacy">Privacy</a>
						<a href="/terms">Terms</a>
					</SiteFooter.Legal>
				</SiteFooter.Bottom>
			</SiteFooter>
		</StoryPage>
	),
} satisfies Stories;
