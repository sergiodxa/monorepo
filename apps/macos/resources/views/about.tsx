/**
 * The about page: where the HTML came from, the app's version and the Mac it runs on, the
 * controls that change how the app sits in macOS, its permissions, the live note stream,
 * the echo socket, and the crash reports the host saved.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle, RemixNode } from "remix/component";

import { intl } from "@sdxc/i18n/ui";
import { flexWrap, hstack, vstack } from "@sdxc/u/layout";
import { m, pis } from "@sdxc/u/size";
import { Button } from "@sdxc/ui/button";
import { Heading } from "@sdxc/ui/heading";
import { Link } from "@sdxc/ui/link";
import { Text } from "@sdxc/ui/text";

import type { Capabilities, PermissionRow } from "~/app/services/capabilities";
import type { Notice } from "~/app/services/notice";
import type { SystemStatus } from "~/app/services/system";

import { EchoConsole } from "~/resources/components/echo-console";
import { LiveLocation } from "~/resources/components/live-location";
import { NoteCount } from "~/resources/components/note-count";
import en from "~/resources/locales/en";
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
function describe(status: SystemStatus, { t }: I18n): string {
	let { info, mac } = status;
	if (info === null || mac === null) return t("about.noDetails");
	return t("about.details", {
		name: info.name,
		version: info.version,
		build: info.build,
		system: mac.version,
		arch: mac.arch,
	});
}

/** Where the Mac's power comes from, with the battery's charge when macOS reports it. */
function powerSource(power: NonNullable<SystemStatus["power"]>, { t }: I18n): string {
	if (power.source !== "battery") return t("about.onAdapter");
	if (power.battery === null) return t("about.onBattery");
	return t("about.onBatteryLevel", { level: Math.round(power.battery.level * 100) });
}

/** The Mac's power source, thermal state and displays, or a sentence when macOS did not answer. */
function describeMac(status: SystemStatus, intl: I18n): string {
	let { t } = intl;
	let { displays, power } = status;
	if (power === null || displays === null) return t("about.noMac");
	let screens = displays.map((display) =>
		t("about.display", {
			name: display.name,
			width: String(display.frame.width),
			height: String(display.frame.height),
		}),
	);
	return t("about.mac", {
		source: powerSource(power, intl),
		thermal: t(`about.thermal.${power.thermal}`),
		idle: Math.round(power.idleSeconds),
		displays: screens.join(", "),
	});
}

/** What a permission's status reads as beside its reason, including when macOS did not answer. */
function permissionStatus(status: PermissionRow["status"], { t }: I18n): string {
	if (status === "granted") return t("about.permissions.status.granted");
	if (status === "denied") return t("about.permissions.status.denied");
	if (status === "restricted") return t("about.permissions.status.restricted");
	if (status === "prompt") return t("about.permissions.status.prompt");
	return t("about.permissions.status.unknown");
}

/** How a control's on or off state reads beside its name. */
function onOff(on: boolean, { t }: I18n): string {
	return on ? t("about.state.on") : t("about.state.off");
}

/** The permissions whose reason the bundles translate. */
type TranslatedReason = keyof typeof en.about.permissions.reasons;

/** Whether the bundles translate the reason for permission `kind`. */
function hasTranslatedReason(kind: string): kind is TranslatedReason {
	return Object.hasOwn(en.about.permissions.reasons, kind);
}

/** The reason a declared permission is asked for, translated, or as the config gives it. */
function permissionReason(row: PermissionRow, { t }: I18n): string {
	return hasTranslatedReason(row.kind) ? t(`about.permissions.reasons.${row.kind}`) : row.reason;
}

/**
 * Each permission the app declares, with its reason, what macOS reports, and a button that asks
 * for it while macOS never has, or else opens its privacy pane in System Settings; then where
 * this Mac is, once location is allowed.
 */
function Permissions(handle: Handle<Permissions.Props>) {
	return () => {
		let { capabilities } = handle.props;
		let translator = intl(handle);
		let { t } = translator;
		return (
			<form method="post" action={routes.system.href()} mix={vstack({ gap: 2, align: "stretch" })}>
				<input type="hidden" name="intent" value="permission" />
				<Heading level={2}>{t("about.permissions.heading")}</Heading>
				<ul data-slot="permissions" mix={[vstack({ gap: 2, align: "stretch" }), m(0), pis(5)]}>
					{capabilities.permissions.map((row) => (
						<li data-permission={row.kind} data-status={row.status ?? "unknown"}>
							<div mix={hstack({ gap: 3, justify: "between", align: "center" })}>
								<span>
									{t("about.permissions.row", {
										reason: permissionReason(row, translator),
										status: permissionStatus(row.status, translator),
									})}
								</span>
								<Button type="submit" name="value" value={row.kind} size="sm">
									{row.status === "prompt"
										? t("about.permissions.ask")
										: t("about.permissions.change")}
								</Button>
							</div>
						</li>
					))}
				</ul>
				{capabilities.location === null ? (
					<Text>{t("about.permissions.locationOff")}</Text>
				) : (
					<LiveLocation place={capabilities.location} />
				)}
			</form>
		);
	};
}

/** The crash reports the host saved, newest last, with a button that deletes them. */
function CrashReports(handle: Handle<CrashReports.Props>) {
	return () => {
		let { reports } = handle.props;
		let { t } = intl(handle);
		if (reports === null) return <Text>{t("about.crashes.unavailable")}</Text>;
		if (reports.length === 0) return <Text>{t("about.crashes.none")}</Text>;
		return (
			<form method="post" action={routes.crashes.href()} mix={vstack({ gap: 2, align: "stretch" })}>
				<ul mix={[vstack({ gap: 1, align: "stretch" }), m(0), pis(5)]}>
					{reports.map((report) => (
						<li>
							{t("about.crashes.report", {
								time: report.time,
								reason: report.reason,
								version: report.version,
							})}
						</li>
					))}
				</ul>
				<div>
					<Button type="submit" size="sm" color="danger">
						{t("about.crashes.clear")}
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
		let login = status.openAtLogin === "enabled";
		let translator = intl(handle);
		let { t } = translator;

		return (
			<div mix={vstack({ gap: 5, align: "stretch" })}>
				<div mix={vstack({ gap: 3, align: "stretch" })}>
					<Heading size="display">{t("about.heading")}</Heading>
					<p mix={m(0)}>{t("about.intro")}</p>
					<Text>{describe(status, translator)}</Text>
					<Text>{describeMac(status, translator)}</Text>
					<Text>
						{capabilities.voices === null ? "" : t("about.voices", { count: capabilities.voices })}
						{capabilities.pendingReminders === null
							? ""
							: t("about.reminders", { count: capabilities.pendingReminders })}
					</Text>
				</div>
				<NoticeCallout notice={notice} />
				<Control
					label={t("about.appearance.label", {
						value: t(`about.appearance.values.${status.appearance ?? "unknown"}`),
					})}
					intent="appearance"
				>
					<Button type="submit" name="value" value="light" size="sm">
						{t("about.appearance.light")}
					</Button>
					<Button type="submit" name="value" value="dark" size="sm">
						{t("about.appearance.dark")}
					</Button>
					<Button type="submit" name="value" value="system" size="sm">
						{t("about.appearance.system")}
					</Button>
				</Control>
				<Control
					label={t("about.login.label", { state: onOff(login, translator) })}
					intent="login-item"
				>
					<Button type="submit" name="value" value={login ? "off" : "on"} size="sm">
						{login ? t("about.login.disable") : t("about.login.enable")}
					</Button>
				</Control>
				<Control
					label={t("about.awake.label", { state: onOff(status.awake, translator) })}
					intent="awake"
				>
					<Button type="submit" name="value" value={status.awake ? "off" : "on"} size="sm">
						{status.awake ? t("about.awake.disable") : t("about.awake.enable")}
					</Button>
				</Control>
				<Control label={t("about.updates.label")} intent="check-updates">
					<Button type="submit" size="sm">
						{t("about.updates.check")}
					</Button>
					{status.update === undefined ? null : (
						<Button type="submit" name="intent" value="install-update" size="sm" color="brand">
							{t("about.updates.install", { version: status.update })}
						</Button>
					)}
				</Control>
				<Control label={status.dataFolder ?? t("about.dataFolder.label")} intent="data-folder">
					<Button type="submit" size="sm">
						{t("about.dataFolder.show")}
					</Button>
					<Button type="submit" name="intent" value="website" size="sm">
						{t("about.dataFolder.website")}
					</Button>
					<Button type="submit" name="intent" value="relaunch" size="sm">
						{t("about.dataFolder.relaunch")}
					</Button>
				</Control>
				<Control label={t("about.screenshot.label")} intent="screenshot">
					<Button type="submit" size="sm">
						{t("about.screenshot.save")}
					</Button>
				</Control>
				<Permissions capabilities={capabilities} />
				<div mix={vstack({ gap: 2, align: "stretch" })}>
					<Heading level={2}>{t("about.live.heading")}</Heading>
					<Text>{t("about.live.body")}</Text>
					<NoteCount src={routes.noteEvents.href()} count={notes.count} revision={notes.revision} />
					<EchoConsole src={routes.echo.href()} />
				</div>
				<div mix={vstack({ gap: 2, align: "stretch" })}>
					<Heading level={2}>{t("about.crashes.heading")}</Heading>
					<CrashReports reports={capabilities.crashes} />
				</div>
				<p mix={m(0)}>
					<Link href={routes.home.index.href()}>{t("about.back")}</Link>
				</p>
			</div>
		);
	};
}
