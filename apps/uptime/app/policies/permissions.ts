/**
 * The permissions a person grants someone else over their uptime: the AI tools they connect and
 * the support staff who visit their account. Both read this one list, so a permission means the
 * same thing whoever holds it. Each is registered by this name at the identity provider.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AbilityName } from "@sdxc/authz";

import type abilities from "~/app/policies/abilities";

/** An ability's dotted name, as a grant spells it. */
type UptimeAbility = AbilityName<typeof abilities>;

/** The monitoring a person reads: every monitor kind, its results and its reports. */
const MONITORING_READ: UptimeAbility[] = [
	"monitors.read",
	"dnsMonitors.read",
	"tcpMonitors.read",
	"flowMonitors.read",
	"cronJobs.read",
	"reports.read",
];

/**
 * What each permission grants. Changing something includes reading it, so one permission is
 * enough to work. Who belongs to the team, its domains, API keys and billing, and the person's
 * own account stay with the person: no permission grants them.
 */
export const PERMISSIONS = {
	"monitors:read": MONITORING_READ,
	"monitors:write": [
		...MONITORING_READ,
		"monitors.write",
		"dnsMonitors.write",
		"tcpMonitors.write",
		"flowMonitors.write",
		"cronJobs.write",
	],
	"monitors:delete": [
		...MONITORING_READ,
		"monitors.delete",
		"dnsMonitors.delete",
		"tcpMonitors.delete",
		"flowMonitors.delete",
		"cronJobs.delete",
	],
	"checks:run": ["checks.run", "ping.trigger", "ping.api"],
	"alerts:read": ["alerts.read"],
	"alerts:write": ["alerts.read", "alerts.write"],
	"maintenance:read": ["maintenance.read"],
	"maintenance:write": ["maintenance.read", "maintenance.write"],
	"status-pages:read": ["statusPages.read"],
	"status-pages:write": ["statusPages.read", "statusPages.write"],
	"team:read": ["team.read"],
} satisfies Record<string, UptimeAbility[]>;

/** The name of one permission, as a token's `scope` spells it. */
export type Permission = keyof typeof PERMISSIONS;

/** Every permission's name, in the order a person reads them. */
export const PERMISSION_NAMES = Object.keys(PERMISSIONS) as Permission[];

/**
 * The permissions of this app among some granted names, dropping any name the app has retired
 * or never had, which therefore grants nothing.
 *
 * @param granted - The scopes a token carries
 */
export function permissionsIn(granted: readonly string[]): Permission[] {
	return PERMISSION_NAMES.filter((permission) => granted.includes(permission));
}

/** The ceiling role standing for one permission. */
export function permissionRole(permission: Permission): string {
	return `permission:${permission}`;
}

/**
 * The ceiling a set of granted names amounts to, which is empty, and so refuses everything,
 * when none of them is a permission of this app.
 *
 * @param granted - The scopes a token carries
 */
export function permissionCeiling(granted: readonly string[]): string[] {
	return permissionsIn(granted).map(permissionRole);
}
