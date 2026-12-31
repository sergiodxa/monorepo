/**
 * The frame around every signed-in page: its sidebar, top bar and page header, with counts,
 * notices, tabs and the menus that open over it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle, RemixNode } from "remix/component";

import { Button, LinkButton, StatusDot, Text } from "@sdxc/ui";

import type { AppShell as AppShellTypes } from "~/resources/layouts/app-shell";

import { STORY_INTL, STORY_TEAM, StoryPage } from "~/app/test/stories";
import { LONG_NAME } from "~/app/test/story-records";
import AppShell from "~/resources/layouts/app-shell";
import routes from "~/routes/web";

const TEAM = { team: STORY_TEAM.slug };

const VIEWER = { name: "Ana Torres", email: "ana@acme.example.com", avatar: "" };

const QUIET = { http: 0, dns: 0, tcp: 0, cron: 0, flow: 0 };

const DATA = {
	attention: QUIET,
	billingProblem: null,
	isOwner: true,
	accountUrl: "https://auth.example.com/account",
};

/** What every screen is drawn with. */
const PAGE = {
	team: STORY_TEAM,
	teams: [STORY_TEAM],
	viewer: VIEWER,
	isAdmin: true,
	intl: STORY_INTL,
	heading: "HTTP Monitors",
	currentPath: routes.app.team.monitors.index.href(TEAM),
	data: DATA,
	collapsed: false,
	toast: null,
};

/** Where one monitor sits under its list. */
const TRAIL = {
	currentPath: routes.app.team.monitors.show.href({ ...TEAM, monitorId: "http_home" }),
	breadcrumbs: [
		{ label: "Dashboard", href: routes.app.team.dashboard.index.href(TEAM) },
		{ label: "HTTP Monitors", href: routes.app.team.monitors.index.href(TEAM) },
	],
};

namespace Screen {
	export interface Props extends Partial<AppShellTypes.Props> {
		/** The control pressed once the page is ready, for a screen shown with something open. */
		press?: string;
		children?: RemixNode;
	}
}

/** The shell in its own document, around one line of content. */
function Screen(handle: Handle<Screen.Props>) {
	return () => {
		let { press, children, ...props } = handle.props;
		return (
			<StoryPage>
				<div data-story-press={press}>
					<AppShell {...PAGE} {...props}>
						{children ?? <Text>The screen's own content goes here.</Text>}
					</AppShell>
				</div>
			</StoryPage>
		);
	};
}

export default {
	usual: () => (
		<Screen
			description="Every page and endpoint Uptime requests on a schedule."
			actions={
				<LinkButton href="#" variant="outline">
					Import
				</LinkButton>
			}
			primaryAction={<LinkButton href="#">Create Monitor</LinkButton>}
		/>
	),
	needsAttention: () => (
		<Screen data={{ ...DATA, attention: { http: 2, dns: 1, tcp: 0, cron: 14, flow: 120 } }} />
	),
	collapsed: () => (
		<Screen collapsed data={{ ...DATA, attention: { ...QUIET, http: 2, cron: 14 } }} />
	),
	record: () => (
		<Screen
			{...TRAIL}
			heading={LONG_NAME}
			description={
				<code>https://exports.internal.eu-central-1.acme.example.com/v3/invoices/health</code>
			}
			status={<StatusDot color="success">Up</StatusDot>}
			actions={<Button variant="outline">Run now</Button>}
			primaryAction={<LinkButton href="#">Edit</LinkButton>}
		/>
	),
	compact: () => (
		<Screen {...TRAIL} compact heading="Theme" primaryAction={<Button>Save</Button>} />
	),
	member: () => <Screen isAdmin={false} />,
	paymentFailed: () => <Screen data={{ ...DATA, billingProblem: "past_due" }} />,
	unsubscribedMember: () => (
		<Screen isAdmin={false} data={{ ...DATA, billingProblem: "unsubscribed", isOwner: false }} />
	),
	savedToast: () => <Screen toast={{ intent: "success", message: "Monitor created" }} />,
	failedToast: () => (
		<Screen toast={{ intent: "error", message: "We could not delete the monitor. Try again." }} />
	),
	phoneMenu: () => <Screen press={`[aria-label="${STORY_INTL.t("app.layout.shell.menu")}"]`} />,
	teamPicker: () => (
		<Screen
			teams={[
				STORY_TEAM,
				{ id: "team_shop", slug: "shop", name: "Shop", logo: null },
				{ id: "team_long", slug: "long", name: LONG_NAME, logo: null },
			]}
			press='[commandfor="team-picker-menu"]'
		/>
	),
	userMenu: () => <Screen press='[commandfor="user-menu"]' />,
	palette: () => <Screen press='[commandfor="app-palette"]' />,
	keyboardHelp: () => <Screen press='[commandfor="app-keys"]' />,
} satisfies Stories;
