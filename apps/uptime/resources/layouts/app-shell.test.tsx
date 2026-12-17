/**
 * Tests that the signed-in shell sources every string it owns from the request's
 * own translator. A missing or misspelled key renders as the key itself and
 * fails neither typecheck nor any other test, so these assert on the rendered
 * output, and assert it twice — once per locale — so a hardcoded literal that
 * happens to match the English copy still fails.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createI18n } from "@sdxc/i18n";
import { renderToString } from "remix/component/server";
import { describe, expect, test } from "vitest";

import type { AppShellData } from "~/app/http/middleware/app-shell-data";

import de from "~/resources/locales/de";
import en from "~/resources/locales/en";

import AppShell from "./app-shell";

const RESOURCES = { en, de };

/** Queues a toast so the flash region appears in the markup when rendering the shell in `locale`. */
function render(locale: "en" | "de", data: AppShellData | null = null) {
	return renderToString(
		<AppShell
			team={{ id: "team-1", slug: "acme", name: "Acme", logo: null }}
			teams={[{ id: "team-1", slug: "acme", name: "Acme", logo: null }]}
			viewer={{ name: "Ada", email: "ada@acme.test", avatar: "" }}
			isAdmin
			collapsed={false}
			data={data}
			intl={createI18n({ locale, fallbackLanguage: "en", resources: RESOURCES })}
			heading="Dashboard"
			breadcrumbs={[{ label: "Monitors" }]}
			toast={{ intent: "success", message: "Saved" }}
		>
			<p>Body</p>
		</AppShell>,
	);
}

describe("AppShell", () => {
	test("labels the flash toast region from the locale, not a hardcoded string", async () => {
		expect(await render("en")).toContain(`aria-label="${en.app.layout.toasts.region}"`);
	});

	test("relabels the flash toast region when the locale changes", async () => {
		let html = await render("de");

		expect(html).toContain(`aria-label="${de.app.layout.toasts.region}"`);
		expect(html).not.toContain(`aria-label="${en.app.layout.toasts.region}"`);
	});

	/** The nav is the largest block of copy the shell owns, and it used to be English literals. */
	test("translates the sidebar navigation labels", async () => {
		let html = await render("de");

		expect(html).toContain(de.app.layout.sidebar.navigation.items.httpMonitors);
		expect(html).not.toContain(en.app.layout.sidebar.navigation.items.httpMonitors);
	});

	/** Landmark names are invisible on screen, so nothing but an assertion catches them. */
	test("translates the landmark and menu labels a screen reader announces", async () => {
		let html = await render("de");

		expect(html).toContain(`aria-label="${de.app.layout.shell.menu}"`);
		expect(html).toContain(`aria-label="${de.app.layout.shell.nav}"`);
		expect(html).toContain(`aria-label="${de.app.layout.breadcrumbs.label}"`);
		expect(html).toContain(`aria-label="${de.app.layout.sidebar.userMenu.label}"`);
		expect(html).toContain(de.app.layout.sidebar.account.signOut);
	});

	test("counts each kind's failing monitors beside its nav row, named for a screen reader", async () => {
		let html = await render("en", {
			attention: { http: 2, dns: 0, tcp: 0, flow: 0, cron: 1 },
			billingProblem: null,
			isOwner: true,
			accountUrl: null,
		});

		expect(html).toContain(">2 need attention<");
		expect(html).toContain(">1 need attention<");
		expect(html).not.toContain("0 need attention");
	});

	test("shows the billing banner with the payment link to the owner only", async () => {
		let asOwner = await render("en", {
			attention: { http: 0, dns: 0, tcp: 0, flow: 0, cron: 0 },
			billingProblem: "past_due",
			isOwner: true,
			accountUrl: null,
		});
		let asMember = await render("en", {
			attention: { http: 0, dns: 0, tcp: 0, flow: 0, cron: 0 },
			billingProblem: "past_due",
			isOwner: false,
			accountUrl: null,
		});

		expect(asOwner).toContain(en.page.billing.banner.cta);
		expect(asMember).toContain(en.page.billing.banner.member);
		expect(asMember).not.toContain(en.page.billing.banner.cta);
	});

	test("offers the owner of unsubscribed monitors a subscription, and tells a member who can", async () => {
		let attention = { http: 0, dns: 0, tcp: 0, flow: 0, cron: 0 };
		let copy = en.page.billing.banner.unsubscribed;
		let asOwner = await render("en", {
			attention,
			billingProblem: "unsubscribed",
			isOwner: true,
			accountUrl: null,
		});
		let asMember = await render("en", {
			attention,
			billingProblem: "unsubscribed",
			isOwner: false,
			accountUrl: null,
		});

		expect(asOwner).toContain(`>${copy.cta}<`);
		expect(asMember).toContain("Ask them to subscribe.");
		expect(asMember).not.toContain(`>${copy.cta}<`);
	});

	test("offers every destination in the command palette with its g-key", async () => {
		let html = await render("en");

		expect(html).toContain(`aria-label="${en.app.layout.palette.title}"`);
		expect(html).toContain(en.app.layout.palette.create.http);
		expect(html).toContain('data-palette-shortcut="g h"');
		expect(html).toContain(`aria-label="${en.app.layout.help.trigger}"`);
	});

	test("links to the viewer's account as a full page load, when there is one to open", async () => {
		let data = {
			attention: { http: 0, dns: 0, tcp: 0, flow: 0, cron: 0 },
			billingProblem: null,
			isOwner: true,
			accountUrl: "https://auth.acme.test/portal?page=profile",
		};
		let html = await render("en", data);

		expect(/<a[^>]*href="https:\/\/auth\.acme\.test[^>]*>/.exec(html)?.[0]).toContain(
			"data-rmx-document",
		);
		expect(html).toContain(en.app.layout.sidebar.account.manage);
		expect(await render("en", { ...data, accountUrl: null })).not.toContain(
			en.app.layout.sidebar.account.manage,
		);
	});
});
