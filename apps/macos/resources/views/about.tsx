/**
 * The about page: where the HTML came from, the app's version and the Mac it runs on, the
 * controls that change how the app sits in macOS, its permissions, the live note stream,
 * the echo socket, and the crash reports the host saved.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { flexWrap, hstack, vstack } from "@sdxc/u/layout";
import { m, pis } from "@sdxc/u/size";
import { Button } from "@sdxc/ui/button";
import { Heading } from "@sdxc/ui/heading";
import { Link } from "@sdxc/ui/link";
import { Text } from "@sdxc/ui/text";

import type { Capabilities } from "~/app/services/capabilities";
import type { Notice } from "~/app/services/notice";
import type { SystemStatus } from "~/app/services/system";

import { EchoConsole } from "~/resources/components/echo-console";
import { NoteCount } from "~/resources/components/note-count";
import NoticeCallout from "~/resources/views/notice";
import routes from "~/routes/web";

namespace AboutView {
	export interface Props {
		status: SystemStatus;
		capabilities: Capabilities;
		/** The note count and store revision the live count starts from. */
		notes: { count: number; revision: number };
		notice: Notice | undefined;
	}
}

namespace Permissions {
	export interface Props {
		capabilities: Capabilities;
	}
}

namespace CrashReports {
	export interface Props {
		/** The saved reports, or `null` when macOS did not answer. */
		reports: Capabilities["crashes"];
	}
}

namespace Control {
	export interface Props {
		/** What the control changes, beside its buttons. */
		label: string;
		/** The `intent` every button in this control posts. */
		intent: string;
		children: RemixNode;
	}
}

/** One row of buttons posting the same `intent` to the system route, each with its own `value`. */
function Control(handle: Handle<Control.Props>) {
	return () => {
		let { children, intent, label } = handle.props;
		return (
			<form method="post" action={routes.system.href()} mix={vstack({ gap: 1, align: "stretch" })}>
				<input type="hidden" name="intent" value={intent} />
				<Text>{label}</Text>
				<div mix={[hstack({ gap: 2 }), flexWrap("wrap")]}>{children}</div>
			</form>
		);
	};
}

/** The app and Mac details, or a sentence when macOS did not answer. */
function describe(status: SystemStatus): string {
	let { info } = status;
	if (info === null) return "macOS did not report the app's details.";
	return `${info.name} ${info.version} (${info.build}) on macOS ${info.systemVersion}, ${info.architecture}.`;
}

/** The Mac's power source, thermal state and displays, or a sentence when macOS did not answer. */
function describeMac(status: SystemStatus): string {
	let { displays, power } = status;
	if (power === null || displays === null) return "macOS did not report the power or displays.";
	let source = power.onBattery
		? `On battery${power.batteryLevel === null ? "" : ` at ${Math.round(power.batteryLevel * 100)}%`}`
		: "On power adapter";
	let screens = displays.map(
		(display) => `${display.name} ${display.frame.width}×${display.frame.height}`,
	);
	return `${source}, thermal state ${power.thermal}, idle ${Math.round(power.idleSeconds)}s. ${screens.join(", ")}.`;
}

/** What a permission's status reads as beside its reason. */
const PERMISSION_STATUS: Record<string, string> = {
	granted: "Allowed",
	denied: "Not allowed",
	restricted: "Restricted on this Mac",
	"not-determined": "Not asked yet",
};

/**
 * Each permission the app declares, with its reason, what macOS reports, and a button that
 * opens its privacy pane in System Settings; then where this Mac is, once location is allowed.
 */
function Permissions(handle: Handle<Permissions.Props>) {
	return () => {
		let { capabilities } = handle.props;
		return (
			<form method="post" action={routes.system.href()} mix={vstack({ gap: 2, align: "stretch" })}>
				<input type="hidden" name="intent" value="permission" />
				<Heading level={2}>Permissions</Heading>
				<ul data-slot="permissions" mix={[vstack({ gap: 2, align: "stretch" }), m(0), pis(5)]}>
					{capabilities.permissions.map((row) => (
						<li data-permission={row.kind} data-status={row.status ?? "unknown"}>
							<div mix={hstack({ gap: 3, justify: "between", align: "center" })}>
								<span>
									{row.reason} {PERMISSION_STATUS[row.status ?? ""] ?? "Unknown"}.
								</span>
								<Button type="submit" name="value" value={row.kind} size="sm">
									Change…
								</Button>
							</div>
						</li>
					))}
				</ul>
				<Text>
					{capabilities.location === null
						? "Allow location to see where these notes are written."
						: `Written near ${capabilities.location}.`}
				</Text>
			</form>
		);
	};
}

/** The crash reports the host saved, newest last, with a button that deletes them. */
function CrashReports(handle: Handle<CrashReports.Props>) {
	return () => {
		let { reports } = handle.props;
		if (reports === null) return <Text>macOS did not list crash reports.</Text>;
		if (reports.length === 0) return <Text>No crash reports.</Text>;
		return (
			<form method="post" action={routes.crashes.href()} mix={vstack({ gap: 2, align: "stretch" })}>
				<ul mix={[vstack({ gap: 1, align: "stretch" }), m(0), pis(5)]}>
					{reports.map((report) => (
						<li>
							{report.time}: {report.reason} (version {report.version})
						</li>
					))}
				</ul>
				<div>
					<Button type="submit" size="sm" color="danger">
						Clear crash reports
					</Button>
				</div>
			</form>
		);
	};
}

/** Renders the details, then each control, under the last notice. */
export default function AboutView(handle: Handle<AboutView.Props>) {
	return () => {
		let { capabilities, notes, notice, status } = handle.props;
		let login = status.loginItem?.enabled === true;
		return (
			<div mix={vstack({ gap: 5, align: "stretch" })}>
				<div mix={vstack({ gap: 3, align: "stretch" })}>
					<Heading size="display">About</Heading>
					<p mix={m(0)}>
						This window is AppKit. The page was rendered by a Remix router running in another WebKit
						view, and the request never left the process.
					</p>
					<Text>{describe(status)}</Text>
					<Text>{describeMac(status)}</Text>
					<Text>
						{capabilities.voices === null
							? ""
							: `${capabilities.voices} voices can read notes aloud. `}
						{capabilities.pendingReminders === null
							? ""
							: `${capabilities.pendingReminders} saved-note reminders are waiting.`}
					</Text>
				</div>
				<NoticeCallout notice={notice} />
				<Control label={`Appearance: ${status.appearance ?? "unknown"}`} intent="appearance">
					<Button type="submit" name="value" value="light" size="sm">
						Light
					</Button>
					<Button type="submit" name="value" value="dark" size="sm">
						Dark
					</Button>
					<Button type="submit" name="value" value="system" size="sm">
						Match the system
					</Button>
				</Control>
				<Control label={`Open at login: ${login ? "on" : "off"}`} intent="login-item">
					<Button type="submit" name="value" value={login ? "off" : "on"} size="sm">
						{login ? "Don’t open at login" : "Open at login"}
					</Button>
				</Control>
				<Control label={`Keep the Mac awake: ${status.awake ? "on" : "off"}`} intent="awake">
					<Button type="submit" name="value" value={status.awake ? "off" : "on"} size="sm">
						{status.awake ? "Let the Mac sleep" : "Keep the Mac awake"}
					</Button>
				</Control>
				<Control label="Updates" intent="check-updates">
					<Button type="submit" size="sm">
						Check for updates
					</Button>
					{status.update === undefined ? null : (
						<Button type="submit" name="intent" value="install-update" size="sm" color="brand">
							Install {status.update}
						</Button>
					)}
				</Control>
				<Control label={status.dataFolder ?? "The data folder"} intent="data-folder">
					<Button type="submit" size="sm">
						Show the data folder
					</Button>
					<Button type="submit" name="intent" value="website" size="sm">
						Open remix.run
					</Button>
					<Button type="submit" name="intent" value="relaunch" size="sm">
						Relaunch
					</Button>
				</Control>
				<Permissions capabilities={capabilities} />
				<div mix={vstack({ gap: 2, align: "stretch" })}>
					<Heading level={2}>Live from the router</Heading>
					<Text>
						The count streams from the router as notes change; the console talks to it over a
						WebSocket.
					</Text>
					<NoteCount src={routes.noteEvents.href()} count={notes.count} revision={notes.revision} />
					<EchoConsole src={routes.echo.href()} />
				</div>
				<div mix={vstack({ gap: 2, align: "stretch" })}>
					<Heading level={2}>Crash reports</Heading>
					<CrashReports reports={capabilities.crashes} />
				</div>
				<p mix={m(0)}>
					<Link href={routes.home.index.href()}>Back to notes</Link>
				</p>
			</div>
		);
	};
}
