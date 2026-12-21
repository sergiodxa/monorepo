/**
 * The authorization server's models, bound per request and per job as `ctx.models`. Each
 * entry imports its module on first use, so an invocation evaluates only the models it
 * touches, the way routes load only the controllers a request reaches.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BoundModels } from "@sdxc/data-model";

import { createModels } from "@sdxc/data-model";

import type { AgentConnections } from "./agent-connections";
import type { AuditEvents } from "./audit-events";
import type { Authenticators } from "./authenticators";
import type { BackupEmails } from "./backup-emails";
import type { ClientScopes } from "./client-scopes";
import type { ClientSecrets } from "./client-secrets";
import type { Clients } from "./clients";
import type { Connections } from "./connections";
import type { Credentials } from "./credentials";
import type { EmailChanges } from "./email-changes";
import type { EmailCodes } from "./email-codes";
import type { Grants } from "./grants";
import type { Passkeys } from "./passkeys";
import type { RecoveryCodes } from "./recovery-codes";
import type { SecurityEvents } from "./security-events";
import type { Sessions } from "./sessions";
import type { SignInDays } from "./sign-in-days";
import type { Subjects } from "./subjects";
import type { SupportRequests } from "./support-requests";
import type { TwoStepResets } from "./two-step-resets";

/** The registry the router, the job dispatcher and the command line each bind per invocation. */
export default createModels({
	subjects: () => import("./subjects"),
	credentials: () => import("./credentials"),
	connections: () => import("./connections"),
	clients: () => import("./clients"),
	clientSecrets: () => import("./client-secrets"),
	grants: () => import("./grants"),
	sessions: () => import("./sessions"),
	emailChanges: () => import("./email-changes"),
	backupEmails: () => import("./backup-emails"),
	emailCodes: () => import("./email-codes"),
	passkeys: () => import("./passkeys"),
	authenticators: () => import("./authenticators"),
	recoveryCodes: () => import("./recovery-codes"),
	twoStepResets: () => import("./two-step-resets"),
	signInDays: () => import("./sign-in-days"),
	supportRequests: () => import("./support-requests"),
	agentConnections: () => import("./agent-connections"),
	clientScopes: () => import("./client-scopes"),
	securityEvents: () => import("./security-events"),
	auditEvents: () => import("./audit-events"),
});

/**
 * Every registry entry by name. Typing the bound registry from this interface resolves each
 * model only when it is read, so a model method can reach a sibling through
 * `this.context.models` and keep every model typed.
 */
export interface AuthModelEntries {
	subjects: typeof Subjects;
	credentials: typeof Credentials;
	connections: typeof Connections;
	clients: typeof Clients;
	clientSecrets: typeof ClientSecrets;
	grants: typeof Grants;
	sessions: typeof Sessions;
	emailChanges: typeof EmailChanges;
	backupEmails: typeof BackupEmails;
	emailCodes: typeof EmailCodes;
	passkeys: typeof Passkeys;
	authenticators: typeof Authenticators;
	recoveryCodes: typeof RecoveryCodes;
	twoStepResets: typeof TwoStepResets;
	signInDays: typeof SignInDays;
	supportRequests: typeof SupportRequests;
	agentConnections: typeof AgentConnections;
	clientScopes: typeof ClientScopes;
	securityEvents: typeof SecurityEvents;
	auditEvents: typeof AuditEvents;
}

/** The registry bound to one request or job, for code handed `ctx.models`. */
export type AuthModels = BoundModels<AuthModelEntries>;
