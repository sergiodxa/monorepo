/**
 * The identity provider's own browser session: a signed, httpOnly cookie naming a
 * record in KV that holds the tokens this server issued to itself and the
 * authorization request currently in flight.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { KVSessionStorage } from "@sdxc/session-storage-kv";
import { createCookie } from "remix/cookie";
import { getContext } from "remix/middleware/async-context";
import { session } from "remix/middleware/session";
import { Session } from "remix/session";

import type { ProviderId } from "~/config/providers";

/**
 * Name of the signed cookie carrying the session id.
 *
 * A distinct cookie name guarantees a rollback always finds a cookie already in the
 * format it expects, ready to parse from the first read.
 */
const SESSION_COOKIE_NAME = "auth:session";

/**
 * The cookie's name over HTTPS. Browsers accept a `__Host-` cookie only from this exact host,
 * so a site on a sibling subdomain can neither receive it nor plant one of its own.
 */
const SECURE_SESSION_COOKIE_NAME = `__Host-${SESSION_COOKIE_NAME}`;

/** Session lifetime in seconds (30 days), matching the KV entry TTL and the cookie's `maxAge`. */
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30;

/** Key prefix session records are stored under in KV. */
const SESSION_PREFIX = "session:";

/** Keys the session record holds. Read and written only through the accessors below. */
enum SESSION_KEYS {
	ACCESS_TOKEN = "accessToken",
	REFRESH_TOKEN = "refreshToken",
	AUTHZ = "authz",
	EMAIL_CODE = "emailCode",
	PASSKEY_REGISTRATION = "passkeyRegistration",
	PASSKEY_AUTHENTICATION = "passkeyAuthentication",
	PASSWORD_ADDRESS = "passwordAddress",
	HELD_SIGN_IN = "heldSignIn",
	SIGNED_IN = "signedIn",
	TWO_STEP_SETUP = "twoStepSetup",
	RECOVERY_CODES = "recoveryCodes",
	RETURN_TO = "returnTo",
	PENDING_CONNECTION = "pendingConnection",
	LINKING = "linking",
	AGENT_REQUEST = "agentRequest",
	PORTAL = "portal",
}

/** Response modes an authorization request may ask its answer to be delivered in. */
export type ResponseMode = "query" | "fragment" | "form_post";

/** The `prompt` values this server understands (OIDC Core plus Prompt Create 1.0). */
export type PromptValue = "none" | "login" | "consent" | "select_account" | "create";

/**
 * The in-flight authorization request, parked in the session between the `/authorize`
 * redirect and the login flow that completes it. `codeChallenge` and
 * `codeChallengeMethod` ride along so PKCE survives to the request that issues the code.
 */
export interface AuthzState {
	clientId: string;
	state: string;
	redirectUri: string;
	nonce?: string;
	scope?: string[];
	responseMode?: ResponseMode;
	prompt?: PromptValue[];
	codeChallenge?: string;
	codeChallengeMethod?: "S256" | "plain";
	/** Authentication contexts the app asked for, of those this server can meet. */
	acrValues?: string[];
	/** Seconds since the person last proved who they are that the app accepts. */
	maxAge?: number;
}

/**
 * Creates the session middleware, signing its cookie with the given secret and
 * persisting session data in KV under `session:` keys.
 *
 * @param kv - KV namespace backing session storage.
 * @param cookieSecret - Secret the session cookie is signed with.
 * @param secure - Whether the cookie should be marked `Secure`.
 */
export function createSessionMiddleware(kv: KVNamespace, cookieSecret: string, secure: boolean) {
	let cookie = createCookie(secure ? SECURE_SESSION_COOKIE_NAME : SESSION_COOKIE_NAME, {
		path: "/",
		maxAge: SESSION_TTL_SECONDS,
		httpOnly: true,
		sameSite: "Lax",
		secure,
		secrets: [cookieSecret],
	});

	let storage = new KVSessionStorage(kv, {
		ttlSeconds: SESSION_TTL_SECONDS,
		prefix: SESSION_PREFIX,
	});

	return session(cookie, storage);
}

/**
 * The current request's session.
 *
 * @throws When the session middleware did not run for this request.
 */
function readSession(): Session {
	let value = getContext().get(Session);
	if (!value) throw new Error("No session in context: the session middleware did not run.");
	return value;
}

/**
 * The access token this server issued to itself for the signed-in person, or `null`
 * when nobody is signed in to the identity provider itself.
 */
export function getAccessToken(): string | null {
	let value = readSession().get(SESSION_KEYS.ACCESS_TOKEN);
	return typeof value === "string" ? value : null;
}

/** The refresh token paired with {@link getAccessToken}, or `null` when there is none. */
export function getRefreshToken(): string | null {
	let value = readSession().get(SESSION_KEYS.REFRESH_TOKEN);
	return typeof value === "string" ? value : null;
}

/**
 * Stores both tokens for the signed-in person, always written together: only a session
 * holding both can refresh itself or recover from a failed request.
 */
export function setTokens(accessToken: string, refreshToken: string): void {
	let value = readSession();
	value.set(SESSION_KEYS.ACCESS_TOKEN, accessToken);
	value.set(SESSION_KEYS.REFRESH_TOKEN, refreshToken);
}

/**
 * Gives this browser's session a new id and deletes the record under the old one. Called at
 * every proof of who someone is, so an id known before it never names a signed-in session.
 */
export function rotateSession(): void {
	readSession().regenerateId(true);
}

/** Remembers the page a person was sent away from to prove their second step. */
export function setReturnTo(path: string): void {
	readSession().set(SESSION_KEYS.RETURN_TO, path);
}

/** Takes the page to go back to out of the session, or `null` when there is none. */
export function takeReturnTo(): string | null {
	let value = readSession().get(SESSION_KEYS.RETURN_TO);
	readSession().unset(SESSION_KEYS.RETURN_TO);
	return typeof value === "string" ? value : null;
}

/** Drops both tokens, which signs the person out of the identity provider itself. */
export function unsetTokens(): void {
	let value = readSession();
	value.unset(SESSION_KEYS.ACCESS_TOKEN);
	value.unset(SESSION_KEYS.REFRESH_TOKEN);
}

/**
 * Discards the whole session record: the KV entry is deleted and the response replaces
 * the cookie with an empty one. Call this last, once the response is decided — a
 * destroyed session throws on any further access.
 */
export function destroySession(): void {
	readSession().destroy();
}

/**
 * The authorization request currently in flight, or `null` when none is parked. The
 * stored value is checked structurally, so a record from an older deployment or a
 * changed format still reads as none parked, keeping the code issuer safe from it.
 */
export function getAuthz(): AuthzState | null {
	let value: unknown = readSession().get(SESSION_KEYS.AUTHZ);
	if (typeof value !== "object" || value === null) return null;

	let candidate = value as Partial<AuthzState>;
	if (typeof candidate.clientId !== "string") return null;
	if (typeof candidate.state !== "string") return null;
	if (typeof candidate.redirectUri !== "string") return null;

	return candidate as AuthzState;
}

/**
 * Parks an authorization request for the login flow that is about to run. A sign-in still
 * held and an address at the password step are dropped, so each only ever belongs to the
 * request, and the person, that started it.
 */
export function setAuthz(authz: AuthzState): void {
	readSession().set(SESSION_KEYS.AUTHZ, authz);
	readSession().unset(SESSION_KEYS.HELD_SIGN_IN);
	readSession().unset(SESSION_KEYS.PASSWORD_ADDRESS);
	readSession().unset(SESSION_KEYS.PENDING_CONNECTION);
}

/** Clears the parked authorization request once it has been answered. */
export function unsetAuthz(): void {
	readSession().unset(SESSION_KEYS.AUTHZ);
}

/**
 * The email code this browser asked for: the lowercased address it went to and the nonce
 * its digest was derived with. The nonce lives only in this server-side record, so a code
 * typed into another browser, or read from a leaked database row, cannot be checked.
 */
export interface EmailCodeState {
	address: string;
	nonce: string;
	/** What the code is for, so one sent to sign in never resets anything; absent means signing in. */
	purpose?: EmailCodePurpose;
}

/** What an emailed code proves the inbox for. */
export type EmailCodePurpose =
	| "sign-in"
	| "two-step-reset"
	| "add-password"
	| "connect-provider"
	| "change-email"
	| "backup-email"
	| "recover-account";

/**
 * The email code this browser is waiting on for a purpose, or `null` when it asked for none.
 * A record of another shape reads as none, the same as {@link getAuthz}.
 */
export function getEmailCode(purpose: EmailCodePurpose = "sign-in"): EmailCodeState | null {
	let value: unknown = readSession().get(SESSION_KEYS.EMAIL_CODE);
	if (typeof value !== "object" || value === null) return null;

	let candidate = value as Partial<EmailCodeState>;
	if (typeof candidate.address !== "string") return null;
	if (typeof candidate.nonce !== "string") return null;
	if ((candidate.purpose ?? "sign-in") !== purpose) return null;

	return candidate as EmailCodeState;
}

/** Records the email code this browser just asked for, replacing any earlier one. */
export function setEmailCode(state: EmailCodeState): void {
	readSession().set(SESSION_KEYS.EMAIL_CODE, state);
}

/** Forgets the email code this browser was waiting on, once it is spent or abandoned. */
export function unsetEmailCode(): void {
	readSession().unset(SESSION_KEYS.EMAIL_CODE);
}

/** Who another provider says a person is, as this server reads it. */
export interface ProviderIdentity {
	provider: ProviderId;
	/** The provider's own permanent id for the account. */
	externalId: string;
	/** The account's name at the provider, which tells two of them apart. */
	accountName: string;
	displayName: string;
	/** The account's picture at the provider, or an empty string. */
	avatar: string;
}

/**
 * A provider sign-in that waits for the person to prove the address it gave. Only this browser's
 * server-side session carries it, so the code typed back connects the account that signed in here.
 */
export interface PendingConnection extends ProviderIdentity {
	address: string;
	issuedAt: number;
}

/** The provider sign-in waiting for its address to be proved, or `null` when there is none. */
export function getPendingConnection(): PendingConnection | null {
	let value: unknown = readSession().get(SESSION_KEYS.PENDING_CONNECTION);
	if (typeof value !== "object" || value === null) return null;
	let candidate = value as Partial<PendingConnection>;
	if (typeof candidate.address !== "string" || typeof candidate.issuedAt !== "number") return null;
	if (typeof candidate.externalId !== "string") return null;
	return candidate as PendingConnection;
}

/** Holds a provider sign-in until its address is proved. */
export function setPendingConnection(state: PendingConnection): void {
	readSession().set(SESSION_KEYS.PENDING_CONNECTION, state);
}

/** Forgets the waiting provider sign-in, once it is connected or left behind. */
export function unsetPendingConnection(): void {
	readSession().unset(SESSION_KEYS.PENDING_CONNECTION);
}

/** A provider account being connected from the account area. */
export interface LinkingState {
	/** Who asked to connect it, which must still be who is signed in when it comes back. */
	subjectId: string;
	/** The OAuth `state` sent to the provider, which tells its answer from a sign-in's. */
	state: string;
	issuedAt: number;
}

/** Remembers that the provider's next answer connects an account, for whoever is signed in. */
export function setLinking(state: LinkingState): void {
	readSession().set(SESSION_KEYS.LINKING, state);
}

/** The connection a provider answer with this `state` finishes, or `null` when it is a sign-in's. */
function getLinking(state: string | null): LinkingState | null {
	let value: unknown = readSession().get(SESSION_KEYS.LINKING);
	if (typeof value !== "object" || value === null || state === null) return null;
	let candidate = value as Partial<LinkingState>;
	if (candidate.state !== state || typeof candidate.issuedAt !== "number") return null;
	return candidate as LinkingState;
}

/** Whether a provider answer with this `state` connects an account instead of signing in. */
export function isLinking(state: string | null): boolean {
	return getLinking(state) !== null;
}

/** Takes the connection this provider answer finishes out of the session, so it is used once. */
export function takeLinking(state: string | null): LinkingState | null {
	let linking = getLinking(state);
	if (linking) readSession().unset(SESSION_KEYS.LINKING);
	return linking;
}

/** What an AI tool asked for, while its person reads the page that says so. */
export interface AgentRequestState {
	/** Printed in the page, so an answer counts only for the request it was read on. */
	id: string;
	askedAt: number;
	/** Who was asked, which must still be who is signed in when they answer. */
	subjectId: string;
	/** The address of the tool's own document, and the name it gives there. */
	agentId: string;
	agentName: string;
	/** The app it wants to use, and that app's MCP address. */
	clientId: string;
	resource: string;
	redirectUri: string;
	state?: string;
	codeChallenge: string;
	/** The permissions the page showed, and the ones among them that take a tick. */
	scopes: { name: string; label: string; makesChanges: boolean }[];
	/** Whether it asked to renew its access. */
	offline: boolean;
}

/** Remembers what a tool asked for, replacing any earlier request. */
export function setAgentRequest(request: AgentRequestState): void {
	readSession().set(SESSION_KEYS.AGENT_REQUEST, request);
}

/** Takes the waiting request out of the session, so it is answered once; `null` when none waits. */
export function takeAgentRequest(): AgentRequestState | null {
	let value: unknown = readSession().get(SESSION_KEYS.AGENT_REQUEST);
	readSession().unset(SESSION_KEYS.AGENT_REQUEST);
	if (typeof value !== "object" || value === null) return null;
	let candidate = value as Partial<AgentRequestState>;
	if (typeof candidate.id !== "string" || typeof candidate.askedAt !== "number") return null;
	return candidate as AgentRequestState;
}

/** The address this browser is giving a password for, or `null` when it is at another step. */
export function getPasswordAddress(): string | null {
	let value = readSession().get(SESSION_KEYS.PASSWORD_ADDRESS);
	return typeof value === "string" ? value : null;
}

/** Moves this browser to the password step for an address. */
export function setPasswordAddress(address: string): void {
	readSession().set(SESSION_KEYS.PASSWORD_ADDRESS, address);
}

/** Leaves the password step, once the person starts over with another address. */
export function unsetPasswordAddress(): void {
	readSession().unset(SESSION_KEYS.PASSWORD_ADDRESS);
}

/** Which passkey ceremony a challenge was issued for; each keeps its own, so neither clobbers the other. */
export type PasskeyCeremony = "registration" | "authentication";

/** A passkey challenge this browser was issued, and when, so a stale one can be refused. */
export interface PasskeyChallengeState {
	challenge: string;
	issuedAt: number;
}

/** The session key each ceremony's challenge lives under. */
function passkeyChallengeKey(ceremony: PasskeyCeremony): SESSION_KEYS {
	return ceremony === "registration"
		? SESSION_KEYS.PASSKEY_REGISTRATION
		: SESSION_KEYS.PASSKEY_AUTHENTICATION;
}

/** Records the challenge just issued for a ceremony, replacing any earlier one. */
export function setPasskeyChallenge(
	ceremony: PasskeyCeremony,
	challenge: string,
	now: number,
): void {
	readSession().set(passkeyChallengeKey(ceremony), { challenge, issuedAt: now });
}

/**
 * Takes the challenge issued for a ceremony out of the session, or `null` when none is held.
 * Reading spends it, so one challenge verifies at most one response.
 */
export function takePasskeyChallenge(ceremony: PasskeyCeremony): PasskeyChallengeState | null {
	let session = readSession();
	let key = passkeyChallengeKey(ceremony);
	let value: unknown = session.get(key);
	session.unset(key);

	if (typeof value !== "object" || value === null) return null;
	let candidate = value as Partial<PasskeyChallengeState>;
	if (typeof candidate.challenge !== "string" || typeof candidate.issuedAt !== "number") {
		return null;
	}
	return candidate as PasskeyChallengeState;
}

/**
 * What a proved sign-in waits on: an answer to the passkey and password offer, the second
 * step, a person saving their recovery codes, a new person's name, or whether to keep an account
 * that waits to be deleted.
 */
export type HeldSignInStep = (typeof HELD_STEPS)[number];

/** Every step a stored sign-in may name; one naming anything else reads as none held. */
const HELD_STEPS = ["offer", "two-step", "recovery-codes", "onboarding", "keep-account"] as const;

/**
 * How a person proved who they are, in this sign-in or in the one their browser already had.
 * It travels with the sign-in to the session that records it and the tokens that report it.
 */
export interface SignInProof {
	subjectId: string;
	/** The `amr` values of every way the person proved who they are (RFC 8176). */
	methods: string[];
	/** When the first step was proved; `null` for a session opened before this was recorded. */
	authenticatedAt: number | null;
	/** When the second step was proved, or `null` while it was not. */
	secondFactorAt: number | null;
	/** When the passkey used was added, or `null` when the person came in another way. */
	passkeySince: number | null;
	/** When the session it was already signed in by ends, which the one it opens does not outlive. */
	expiresAt?: number;
	/** Set when the browser was already signed in and only the second step was asked for. */
	renewed?: boolean;
}

/**
 * A sign-in already proved and held back for one more step before the relying party is
 * answered. Only this browser's server-side session carries it, so the subject it names is
 * one this browser just proved.
 */
export interface HeldSignInState extends SignInProof {
	issuedAt: number;
	step: HeldSignInStep;
	/** Whether the account still has a username this server made up, so its person is asked for one last. */
	unnamed: boolean;
	/** New passwords refused while this sign-in waits, absent until the first one. */
	refusedPasswords?: number;
	/** Whether a code mailed while this sign-in waits proved its inbox, absent until one does. */
	inboxProved?: boolean;
}

/** The sign-in this browser is holding, or `null` when there is none. */
export function getHeldSignInState(): HeldSignInState | null {
	let value: unknown = readSession().get(SESSION_KEYS.HELD_SIGN_IN);
	if (typeof value !== "object" || value === null) return null;

	let candidate = value as Partial<HeldSignInState>;
	if (typeof candidate.subjectId !== "string" || typeof candidate.issuedAt !== "number") {
		return null;
	}
	if (!candidate.step || !HELD_STEPS.includes(candidate.step)) return null;
	if (!Array.isArray(candidate.methods)) return null;
	if (typeof candidate.unnamed !== "boolean") return null;
	return candidate as HeldSignInState;
}

/** Holds a proved sign-in back for a step, replacing the step it was held for before. */
export function setHeldSignIn(state: HeldSignInState): void {
	rotateSession();
	readSession().set(SESSION_KEYS.HELD_SIGN_IN, state);
}

/** Forgets the held sign-in, once its step is answered. */
export function unsetHeldSignIn(): void {
	readSession().unset(SESSION_KEYS.HELD_SIGN_IN);
}

/** The session row this browser's latest sign-in opened, or `null` when it has none. */
export function getSignedInSessionId(): string | null {
	let value = readSession().get(SESSION_KEYS.SIGNED_IN);
	return typeof value === "string" ? value : null;
}

/** Records the session row a sign-in just opened as the one this browser is signed in by. */
export function setSignedInSessionId(id: string): void {
	rotateSession();
	readSession().set(SESSION_KEYS.SIGNED_IN, id);
}

/** Forgets which session this browser was signed in by. */
export function unsetSignedInSessionId(): void {
	readSession().unset(SESSION_KEYS.SIGNED_IN);
}

/** A value sealed for one subject and held for this browser, with when it was made. */
export interface SealedState {
	subjectId: string;
	sealed: string;
	issuedAt: number;
}

/** An authenticator being set up. */
export interface TwoStepSetupState extends SealedState {
	/** Set once the person proved the authenticator this one takes the place of. */
	replaces?: boolean;
}

/** A sealed value out of the session, or `null` when there is none or it has another shape. */
function getSealed(key: SESSION_KEYS): SealedState | null {
	let value: unknown = readSession().get(key);
	if (typeof value !== "object" || value === null) return null;
	let candidate = value as Partial<SealedState>;
	if (typeof candidate.subjectId !== "string" || typeof candidate.sealed !== "string") return null;
	if (typeof candidate.issuedAt !== "number") return null;
	return candidate as SealedState;
}

/** The authenticator secret this browser is setting up, or `null` when it is setting up none. */
export function getTwoStepSetup(): TwoStepSetupState | null {
	return getSealed(SESSION_KEYS.TWO_STEP_SETUP);
}

/** Holds the authenticator secret being set up until a code confirms it. */
export function setTwoStepSetup(state: TwoStepSetupState): void {
	readSession().set(SESSION_KEYS.TWO_STEP_SETUP, state);
}

/** Forgets the setup in progress, once it is confirmed. */
export function unsetTwoStepSetup(): void {
	readSession().unset(SESSION_KEYS.TWO_STEP_SETUP);
}

/** New recovery codes this browser has yet to show or have confirmed, or `null`. */
export function getShownRecoveryCodes(): SealedState | null {
	return getSealed(SESSION_KEYS.RECOVERY_CODES);
}

/** Keeps new recovery codes readable until their person says they saved them. */
export function setShownRecoveryCodes(state: SealedState): void {
	readSession().set(SESSION_KEYS.RECOVERY_CODES, state);
}

/** Forgets the readable recovery codes, after which only their digests exist. */
export function unsetShownRecoveryCodes(): void {
	readSession().unset(SESSION_KEYS.RECOVERY_CODES);
}

/** The app that sent a person to their account, and where it wants them back. */
export interface PortalState {
	appName: string;
	returnTo: string;
	openedAt: number;
}

/** The app to offer the way back to, or `null` when the person came on their own. */
export function getPortal(): PortalState | null {
	let value: unknown = readSession().get(SESSION_KEYS.PORTAL);
	if (typeof value !== "object" || value === null) return null;
	let candidate = value as Partial<PortalState>;
	if (typeof candidate.appName !== "string" || typeof candidate.returnTo !== "string") return null;
	if (typeof candidate.openedAt !== "number") return null;
	return candidate as PortalState;
}

/** Remembers the app that sent a person here, or forgets the one before with `null`. */
export function setPortal(state: PortalState | null): void {
	if (state) readSession().set(SESSION_KEYS.PORTAL, state);
	else readSession().unset(SESSION_KEYS.PORTAL);
}
