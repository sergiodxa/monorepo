/**
 * Router-level tests for the four client-administration pages: the paginated listing,
 * registration with its one-time secret reveal, the detail page and its secrets, the editor
 * including both logout channels, and both delete intents. The
 * session-required columns hold the text "true" or "false", which the logout fan-out
 * compares against exactly, so the editor tests assert on those strings.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { unwrap } from "@sdxc/result";
import { beforeEach, describe, expect, test } from "vitest";

import type { TestApp } from "~/app/test/http";
import type { Fixtures } from "~/app/test/seed";

import { logoutUrisOf, redirectUrisOf } from "~/app/models/clients";
import { createTestApp } from "~/app/test/http";
import { ORIGIN, seed, signIn } from "~/app/test/seed";
import { passSecondStep } from "~/app/test/two-step";
import { AUTH_SERVER_CLIENT_ID, AUTH_SERVER_NAME } from "~/config/oidc";
import routes from "~/routes/web";

let app: TestApp;
let fixtures: Fixtures;

/** Promotes the seeded subject and signs the client in as them. */
async function signInAsAdmin(): Promise<void> {
	unwrap(await app.models.subjects.update(fixtures.subjectId, { role: "admin" }));
	await signIn(app, fixtures);
	await passSecondStep(app, fixtures.subjectId);
}

/** Fetches an admin URL, returning a redirect response as-is. */
async function get(path: string): Promise<Response> {
	return await app.fetch(new Request(`${ORIGIN}${path}`, { redirect: "manual" }));
}

/** Posts a form to an admin URL, returning a redirect response as-is. */
async function post(path: string, body: Record<string, string | string[]>): Promise<Response> {
	let fields = Object.entries(body).flatMap(([name, value]) =>
		[value].flat().map((entry) => [name, entry]),
	);
	return await app.fetch(
		new Request(`${ORIGIN}${path}`, {
			method: "POST",
			headers: { "content-type": "application/x-www-form-urlencoded" },
			redirect: "manual",
			body: new URLSearchParams(fields),
		}),
	);
}

const VALID_CLIENT = {
	name: "Third Party",
	description: "A brand new relying party",
	logoUrl: "https://third.example.com/logo.png",
	redirectUri: "https://third.example.com/callback",
	logoutUri: "https://third.example.com/logout",
};

beforeEach(async () => {
	app = await createTestApp();
	fixtures = await seed(app);
	await signInAsAdmin();
});

describe("GET /admin/clients", () => {
	test("lists the registered clients with their redirect URIs", async () => {
		let response = await get(routes.admin.clients.index.href());
		let html = await response.text();

		expect(response.status).toBe(200);
		expect(html).toContain("Client App");
		expect(html).toContain("https://client.example.com/callback");
		expect(html).toContain(routes.admin.client.index.href({ clientId: fixtures.clientId }));
	});

	test("never renders a client secret", async () => {
		let html = await (await get(routes.admin.clients.index.href())).text();

		expect(html).not.toContain(fixtures.clientSecret);
	});

	test("shows no pagination control while everything fits on one page", async () => {
		let html = await (await get(routes.admin.clients.index.href())).text();

		expect(html).not.toContain('data-slot="pagination"');
	});

	test("paginates at ten rows and page two shows the rest", async () => {
		for (let index = 0; index < 10; index++) {
			unwrap(
				await app.models.clients.create({
					name: `Filler ${index}`,
					redirect_uri: `https://filler-${index}.example.com/callback`,
					logout_uri: `https://filler-${index}.example.com/logout`,
				}),
			);
		}

		let first = await (await get(routes.admin.clients.index.href())).text();
		expect(first).toContain('data-slot="pagination"');
		expect(first).toContain("?page=2");

		let second = await (await get(`${routes.admin.clients.index.href()}?page=2`)).text();
		expect(second).toContain("Client App");
		expect(second).not.toContain("Filler 9");
	});

	test("treats a nonsense page number as page one rather than failing", async () => {
		let response = await get(`${routes.admin.clients.index.href()}?page=not-a-number`);

		expect(response.status).toBe(200);
		expect(await response.text()).toContain("Client App");
	});

	test("intent=delete removes the client and its grants, then redirects to the list", async () => {
		unwrap(await app.models.grants.findOrCreate(fixtures.subjectId, fixtures.clientId));

		let response = await post(routes.admin.clients.action.href(), {
			intent: "delete",
			clientId: fixtures.clientId,
		});

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe(routes.admin.clients.index.href());
		expect(await app.models.clients.find(fixtures.clientId)).toBeNull();
		expect(await app.models.grants.countByClientId(fixtures.clientId)).toBe(0);
	});

	test("an unknown intent is refused and deletes nothing", async () => {
		let response = await post(routes.admin.clients.action.href(), {
			intent: "drop-everything",
			clientId: fixtures.clientId,
		});

		expect(response.status).toBe(400);
		expect(await app.models.clients.find(fixtures.clientId)).not.toBeNull();
	});

	test("a delete with no client id is refused", async () => {
		let response = await post(routes.admin.clients.action.href(), { intent: "delete" });

		expect(response.status).toBe(400);
		expect(await app.models.clients.find(fixtures.clientId)).not.toBeNull();
	});
});

describe("/admin/clients/new", () => {
	test("GET renders the registration form", async () => {
		let response = await get(routes.admin.clientNew.index.href());
		let html = await response.text();

		expect(response.status).toBe(200);
		expect(html).toContain('name="redirectUri"');
		expect(html).toContain('name="logoutUri"');
	});

	test("POST registers the client and reveals its secret exactly once", async () => {
		let response = await post(routes.admin.clientNew.action.href(), VALID_CLIENT);
		let html = await response.text();

		expect(response.status).toBe(200);

		let created = await app.models.clients.page({ limit: 1, offset: 0 });
		let client = created[0]!;
		expect(client.name).toBe(VALID_CLIENT.name);
		expect(client.redirect_uri).toBe(VALID_CLIENT.redirectUri);

		expect(html).toContain(client.secret);
		expect(html).toContain("Copy the secret now");

		let detail = await (await get(routes.admin.client.index.href({ clientId: client.id }))).text();
		expect(detail).not.toContain(client.secret);
	});

	test("POST keeps the two-step requirement chosen while registering", async () => {
		await post(routes.admin.clientNew.action.href(), {
			...VALID_CLIENT,
			secondFactorRequired: "on",
		});

		let client = (await app.models.clients.page({ limit: 1, offset: 0 }))[0]!;
		expect(client.second_factor_required).toBe("true");
	});

	test("POST accepts an empty logo URL and stores it as absent", async () => {
		await post(routes.admin.clientNew.action.href(), { ...VALID_CLIENT, logoUrl: "" });

		let client = (await app.models.clients.page({ limit: 1, offset: 0 }))[0]!;
		expect(client.logo_url).toBeNull();
	});

	test("POST stores the website, and its page shows it", async () => {
		await post(routes.admin.clientNew.action.href(), {
			...VALID_CLIENT,
			websiteUrl: "https://new.example.com/home",
		});

		let client = (await app.models.clients.page({ limit: 1, offset: 0 }))[0]!;
		expect(client.website_url).toBe("https://new.example.com/home");

		let detail = await (await get(routes.admin.client.index.href({ clientId: client.id }))).text();
		expect(detail).toContain("https://new.example.com/home");
	});

	test("POST refuses a website that is not a web address and keeps it as typed", async () => {
		let before = await app.models.clients.query().count();

		let response = await post(routes.admin.clientNew.action.href(), {
			...VALID_CLIENT,
			websiteUrl: "javascript:alert(1)",
		});
		let html = await response.text();

		expect(response.status).toBe(400);
		expect(html).toMatch(/<input(?=[^>]*name="websiteUrl")(?=[^>]*aria-invalid="true")/);
		expect(html).toContain('value="javascript:alert(1)"');
		expect(await app.models.clients.query().count()).toBe(before);
	});

	test("POST re-renders the form with a 400 when a URI is not a URL", async () => {
		let before = await app.models.clients.query().count();

		let response = await post(routes.admin.clientNew.action.href(), {
			...VALID_CLIENT,
			redirectUri: "not-a-url",
		});

		expect(response.status).toBe(400);
		expect(await response.text()).toContain('name="redirectUri"');
		expect(await app.models.clients.query().count()).toBe(before);
	});

	test("a failed submission says how to fix each offending field", async () => {
		let response = await post(routes.admin.clientNew.action.href(), {
			name: "",
			description: "x".repeat(281),
			logoUrl: "not-a-url",
			redirectUri: "not-a-url",
			logoutUri: "",
		});
		let html = await response.text();

		expect(html).toContain('aria-invalid="true"');
		expect(html).toContain("Enter a name.");
		expect(html).toContain("Use at most 280 characters.");
		expect(html).toContain("Enter a full web address, or leave this empty.");
		expect(html).toContain("Enter a full address, like https://example.com/callback.");
		expect(html).toContain("Enter a full address, like https://example.com/logout.");
		expect(html).not.toContain("Expected");
	});

	test("POST reports a redirect URI another client already uses on its field", async () => {
		let before = await app.models.clients.query().count();

		let response = await post(routes.admin.clientNew.action.href(), {
			...VALID_CLIENT,
			redirectUri: "https://client.example.com/callback",
		});
		let html = await response.text();

		expect(response.status).toBe(400);
		expect(html).toContain("Another client already uses this redirect URI.");
		expect(html).toMatch(/<input(?=[^>]*name="redirectUri")(?=[^>]*aria-invalid="true")/);
		expect(html).toContain(`value="${VALID_CLIENT.name}"`);
		expect(await app.models.clients.query().count()).toBe(before);
	});

	test("POST registers every address, dropping blanks and repeats", async () => {
		await post(routes.admin.clientNew.action.href(), {
			...VALID_CLIENT,
			redirectUri: [
				VALID_CLIENT.redirectUri,
				"",
				"http://localhost:3000/cb",
				"http://localhost:3000/cb",
			],
			logoutUri: [VALID_CLIENT.logoutUri, "http://localhost:3000/out"],
		});

		let client = (await app.models.clients.page({ limit: 1, offset: 0 }))[0]!;
		expect(redirectUrisOf(client)).toEqual([VALID_CLIENT.redirectUri, "http://localhost:3000/cb"]);
		expect(logoutUrisOf(client)).toEqual([VALID_CLIENT.logoutUri, "http://localhost:3000/out"]);

		let detail = await (await get(routes.admin.client.index.href({ clientId: client.id }))).text();
		expect(detail).toContain("http://localhost:3000/cb");
		expect(detail).toContain("http://localhost:3000/out");
	});

	test("POST marks only the address that was refused", async () => {
		let response = await post(routes.admin.clientNew.action.href(), {
			...VALID_CLIENT,
			redirectUri: [VALID_CLIENT.redirectUri, "localhost"],
		});
		let html = await response.text();

		expect(response.status).toBe(400);
		expect(html.match(/<input[^>]*aria-invalid="true"[^>]*>/g)).toHaveLength(1);
		expect(html).toMatch(/<input(?=[^>]*value="localhost")(?=[^>]*aria-invalid="true")/);
	});

	test("POST refuses an address another client holds as an additional one", async () => {
		unwrap(
			await app.models.clients.edit(fixtures.clientId, {
				additional_redirect_uris: ["http://localhost:3000/cb"],
			}),
		);

		let response = await post(routes.admin.clientNew.action.href(), {
			...VALID_CLIENT,
			redirectUri: [VALID_CLIENT.redirectUri, "http://localhost:3000/cb"],
		});

		expect(response.status).toBe(400);
		expect(await response.text()).toContain("Another client already uses this redirect URI.");
	});

	test("a failed submission keeps everything that was typed", async () => {
		let response = await post(routes.admin.clientNew.action.href(), {
			name: "Typed Name",
			description: "Typed description",
			logoUrl: "https://typed.example.com/logo.png",
			redirectUri: "not-a-url",
			logoutUri: "https://typed.example.com/logout",
		});
		let html = await response.text();

		expect(html).toContain('value="Typed Name"');
		expect(html).toContain("Typed description");
		expect(html).toContain('value="https://typed.example.com/logo.png"');
		expect(html).toContain('value="not-a-url"');
		expect(html).toContain('value="https://typed.example.com/logout"');
	});

	test("POST refuses a description longer than 280 characters", async () => {
		let before = await app.models.clients.query().count();

		let response = await post(routes.admin.clientNew.action.href(), {
			...VALID_CLIENT,
			description: "x".repeat(281),
		});

		expect(response.status).toBe(400);
		expect(await app.models.clients.query().count()).toBe(before);
	});
});

describe("GET /admin/clients/:clientId", () => {
	test("renders the registration, the grant count, and no secret", async () => {
		unwrap(await app.models.grants.findOrCreate(fixtures.subjectId, fixtures.clientId));

		let response = await get(routes.admin.client.index.href({ clientId: fixtures.clientId }));
		let html = await response.text();

		expect(response.status).toBe(200);
		expect(html).toContain(fixtures.clientId);
		expect(html).toContain("https://client.example.com/callback");
		expect(html).toContain("Authorized users");
		expect(html).not.toContain(fixtures.clientSecret);
	});

	test("answers 404 for a client that does not exist", async () => {
		let response = await get(
			routes.admin.client.index.href({ clientId: "00000000-0000-0000-0000-000000000000" }),
		);

		expect(response.status).toBe(404);
	});
});

describe("POST /admin/clients/:clientId", () => {
	test("intent=delete removes the client and its grants", async () => {
		unwrap(await app.models.grants.findOrCreate(fixtures.subjectId, fixtures.clientId));

		let response = await post(routes.admin.client.action.href({ clientId: fixtures.clientId }), {
			intent: "delete",
		});

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe(routes.admin.clients.index.href());
		expect(await app.models.clients.find(fixtures.clientId)).toBeNull();
		expect(await app.models.grants.countByClientId(fixtures.clientId)).toBe(0);
	});

	test("an unknown intent is refused and the client survives", async () => {
		let response = await post(routes.admin.client.action.href({ clientId: fixtures.clientId }), {
			intent: "rotate",
		});

		expect(response.status).toBe(400);
		expect(await app.models.clients.find(fixtures.clientId)).not.toBeNull();
	});
});

describe("the permissions on /admin/clients/:clientId", () => {
	let page: string;
	let scope = {
		intent: "create-scope",
		name: "monitors:write",
		label: "Add and delete monitors",
		makesChanges: "on",
	};

	beforeEach(async () => {
		page = routes.admin.client.index.href({ clientId: fixtures.clientId });
	});

	test("are listed for every app but this server's own", async () => {
		expect(await (await get(page)).text()).toContain("None listed, so people are asked about two");

		let own = routes.admin.client.index.href({ clientId: AUTH_SERVER_CLIENT_ID });
		expect(await (await get(own)).text()).not.toContain("New permission");
	});

	test("are added and removed", async () => {
		expect((await post(page, scope)).status).toBe(303);

		let [created] = await app.models.clientScopes.listByClient(fixtures.clientId);
		expect(created).toMatchObject({ name: "monitors:write", makes_changes: "true" });
		expect(await (await get(page)).text()).toContain("Add and delete monitors");

		await post(page, { intent: "remove-scope", scopeId: created!.id });
		expect(await app.models.clientScopes.listByClient(fixtures.clientId)).toEqual([]);
	});

	test("keep what was typed when refused", async () => {
		let spaced = await post(page, { ...scope, name: "monitors write" });
		let html = await spaced.text();
		expect(spaced.status).toBe(400);
		expect(html).toContain("Use letters, numbers and");
		expect(html).toContain("monitors write");

		expect((await post(page, { ...scope, name: "offline_access" })).status).toBe(400);
		expect(await (await post(page, { ...scope, label: " " })).text()).toContain(
			"Enter what it allows",
		);

		await post(page, scope);
		let taken = await post(page, scope);
		expect(await taken.text()).toContain("This app already has that scope.");
		expect(await app.models.clientScopes.listByClient(fixtures.clientId)).toHaveLength(1);
	});
});

describe("the secrets on /admin/clients/:clientId", () => {
	let detail: string;

	beforeEach(() => {
		detail = routes.admin.client.action.href({ clientId: fixtures.clientId });
	});

	/** The seeded client's secrets, newest first. */
	async function secrets() {
		return await app.models.clientSecrets.listByClient(fixtures.clientId);
	}

	/** Whether a secret still gets the client a token. */
	async function authenticates(secret: string): Promise<boolean> {
		let response = await exchange(secret);
		return response.status === 200;
	}

	/** Asks for a service token with one of the client's secrets. */
	async function exchange(secret: string): Promise<Response> {
		return await post(routes.oauth.token.href(), {
			grant_type: "client_credentials",
			client_id: fixtures.clientId,
			client_secret: secret,
		});
	}

	test("lists each by name, ending, creation and last use, never in full", async () => {
		let unused = unwrap(await app.models.clientSecrets.issue(fixtures.clientId, "Staging"));
		let html = await (await get(detail)).text();

		expect(html).toContain("Staging");
		expect(html).toMatch(new RegExp(`Ends in <code[^>]*>${unused.secret.slice(-4)}</code>`));
		expect(html).toContain("Never used");
		expect(html).toContain("Last used on");
		expect(html).not.toContain(unused.secret);
		expect(html).not.toContain(fixtures.clientSecret);
	});

	test("create-secret reveals a new one once and keeps the old one working", async () => {
		let response = await post(detail, { intent: "create-secret", name: " Production " });
		let html = await response.text();
		let [created] = await secrets();

		expect(response.status).toBe(200);
		expect(created?.name).toBe("Production");
		expect(html).toContain(created!.secret);
		expect(html).toContain("Copy the secret now");
		expect(html).not.toContain(fixtures.clientSecret);
		expect(await (await get(detail)).text()).not.toContain(created!.secret);

		expect(await authenticates(created!.secret)).toBe(true);
		expect(await authenticates(fixtures.clientSecret)).toBe(true);
	});

	test.each([
		["no name", ""],
		["a blank name", "   "],
		["a name over 64 characters", "x".repeat(65)],
	])("create-secret with %s reopens the dialog with the error on the field", async (_, name) => {
		let response = await post(detail, { intent: "create-secret", name });
		let html = await response.text();

		expect(response.status).toBe(400);
		expect(html).toMatch(/<dialog(?=[^>]*id="new-secret")(?=[^>]*\sopen)/);
		expect(html).toMatch(/<input(?=[^>]*name="name")(?=[^>]*aria-invalid="true")/);
		expect(html).toContain("Enter a name of 64 characters or fewer.");
		if (name) expect(html).toContain(`value="${name}"`);
		expect(await secrets()).toHaveLength(1);
	});

	test("create-secret answers 404 for a client that does not exist", async () => {
		let response = await post(routes.admin.client.action.href({ clientId: "missing" }), {
			intent: "create-secret",
			name: "Production",
		});

		expect(response.status).toBe(404);
	});

	test("revoke-secret stops that secret alone", async () => {
		let [first] = await secrets();
		let second = unwrap(await app.models.clientSecrets.issue(fixtures.clientId, "Production"));

		let response = await post(detail, { intent: "revoke-secret", secretId: first!.id });

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe(detail);
		expect(await authenticates(fixtures.clientSecret)).toBe(false);
		expect(await authenticates(second.secret)).toBe(true);
	});

	test("the last secret has no Revoke, and posting it changes nothing", async () => {
		let [last] = await secrets();

		expect(await (await get(detail)).text()).not.toContain("revoke-secret");

		let response = await post(detail, { intent: "revoke-secret", secretId: last!.id });
		expect(response.status).toBe(303);
		expect(await authenticates(fixtures.clientSecret)).toBe(true);
	});

	test("revoke-secret ignores a secret another client holds", async () => {
		let other = unwrap(
			await app.models.clients.create({
				name: "Other",
				redirect_uri: "https://other.example.com/callback",
				logout_uri: "https://other.example.com/logout",
			}),
		);
		unwrap(await app.models.clientSecrets.issue(other.id, "Second"));
		unwrap(await app.models.clientSecrets.issue(fixtures.clientId, "Second"));
		let theirs = (await app.models.clientSecrets.newest(other.id))!;

		await post(detail, { intent: "revoke-secret", secretId: theirs.id });

		expect(await app.models.clientSecrets.listByClient(other.id)).toHaveLength(2);
		expect(await secrets()).toHaveLength(2);
	});

	test("both ask for the second step first", async () => {
		let [first] = await secrets();
		unwrap(await app.models.clientSecrets.issue(fixtures.clientId, "Second"));
		await app.models.sessions
			.query()
			.where({ subject_id: fixtures.subjectId })
			.update({ second_factor_at: null });

		await post(detail, { intent: "create-secret", name: "Third" });
		await post(detail, { intent: "revoke-secret", secretId: first!.id });

		expect(await secrets()).toHaveLength(2);
	});

	test("both are closed to someone who is not an admin", async () => {
		let [first] = await secrets();
		unwrap(await app.models.clientSecrets.issue(fixtures.clientId, "Second"));
		unwrap(await app.models.subjects.update(fixtures.subjectId, { role: "user" }));

		await post(detail, { intent: "create-secret", name: "Third" });
		await post(detail, { intent: "revoke-secret", secretId: first!.id });

		expect(await secrets()).toHaveLength(2);
	});
});

describe("/admin/clients/:clientId/edit", () => {
	test("GET fills the form from the stored row without exposing the secret", async () => {
		let response = await get(routes.admin.clientEdit.index.href({ clientId: fixtures.clientId }));
		let html = await response.text();

		expect(response.status).toBe(200);
		expect(html).toContain('value="https://client.example.com/callback"');
		expect(html).toContain('name="backchannelLogoutUri"');
		expect(html).toContain('name="frontchannelLogoutUri"');
		expect(html).not.toContain(fixtures.clientSecret);
	});

	test("POST persists the edit and redirects to the detail page", async () => {
		let response = await post(
			routes.admin.clientEdit.action.href({ clientId: fixtures.clientId }),
			{
				name: "Renamed App",
				description: "Now with a description",
				websiteUrl: "https://renamed.example.com",
				logoUrl: "",
				redirectUri: "https://renamed.example.com/callback",
				logoutUri: "https://renamed.example.com/logout",
				backchannelLogoutUri: "https://renamed.example.com/backchannel",
				frontchannelLogoutUri: "https://renamed.example.com/frontchannel",
			},
		);

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe(
			routes.admin.client.index.href({ clientId: fixtures.clientId }),
		);

		let client = await app.models.clients.find(fixtures.clientId);
		expect(client?.name).toBe("Renamed App");
		expect(client?.website_url).toBe("https://renamed.example.com");
		expect(client?.redirect_uri).toBe("https://renamed.example.com/callback");
		expect(client?.backchannel_logout_uri).toBe("https://renamed.example.com/backchannel");
		expect(client?.logo_url).toBeNull();
		expect(client?.secret).toBe(fixtures.clientSecret);
	});

	test("the session-required flags round trip as the text 'true' and 'false'", async () => {
		await post(routes.admin.clientEdit.action.href({ clientId: fixtures.clientId }), {
			name: "Client App",
			redirectUri: "https://client.example.com/callback",
			logoutUri: "https://client.example.com/logout",
			backchannelLogoutUri: "https://client.example.com/backchannel",
			backchannelLogoutSessionRequired: "on",
			frontchannelLogoutUri: "https://client.example.com/frontchannel",
		});

		let client = await app.models.clients.find(fixtures.clientId);
		expect(client?.backchannel_logout_session_required).toBe("true");
		expect(client?.frontchannel_logout_session_required).toBe("false");

		let form = await (
			await get(routes.admin.clientEdit.index.href({ clientId: fixtures.clientId }))
		).text();
		expect(form).toContain('name="backchannelLogoutSessionRequired"');

		await post(routes.admin.clientEdit.action.href({ clientId: fixtures.clientId }), {
			name: "Client App",
			redirectUri: "https://client.example.com/callback",
			logoutUri: "https://client.example.com/logout",
			backchannelLogoutUri: "https://client.example.com/backchannel",
			frontchannelLogoutUri: "https://client.example.com/frontchannel",
			frontchannelLogoutSessionRequired: "on",
		});

		let after = await app.models.clients.find(fixtures.clientId);
		expect(after?.backchannel_logout_session_required).toBe("false");
		expect(after?.frontchannel_logout_session_required).toBe("true");
	});

	test("turns the two-step requirement on and off, and shows it", async () => {
		let registration = {
			name: "Client App",
			redirectUri: "https://client.example.com/callback",
			logoutUri: "https://client.example.com/logout",
		};
		let edit = routes.admin.clientEdit.action.href({ clientId: fixtures.clientId });

		await post(edit, { ...registration, secondFactorRequired: "on" });

		let client = await app.models.clients.find(fixtures.clientId);
		expect(client?.second_factor_required).toBe("true");
		expect(await (await get(edit)).text()).toMatch(
			/<input[^>]*name="secondFactorRequired"[^>]*\schecked/,
		);

		await post(edit, registration);

		let after = await app.models.clients.find(fixtures.clientId);
		expect(after?.second_factor_required).toBe("false");
	});

	test("POST sets and clears where the app answers AI tools, one app per address", async () => {
		let registration = {
			name: "Example",
			redirectUri: "https://client.example.com/callback",
			logoutUri: "https://client.example.com/logout",
		};
		let edit = routes.admin.clientEdit.action.href({ clientId: fixtures.clientId });

		await post(edit, { ...registration, resourceUri: "https://client.example.com/mcp/" });
		let client = await app.models.clients.find(fixtures.clientId);
		expect(client?.resource_uri).toBe("https://client.example.com/mcp");
		let detail = routes.admin.client.index.href({ clientId: fixtures.clientId });
		expect(await (await get(detail)).text()).toContain("https://client.example.com/mcp");

		let refused = await post(edit, { ...registration, resourceUri: "http://client.example.com" });
		expect(refused.status).toBe(400);
		expect(await refused.text()).toContain("Enter a full https address, or leave this empty.");

		let other = unwrap(
			await app.models.clients.create({
				name: "Other",
				redirect_uri: "https://other.example.com/callback",
				logout_uri: "https://other.example.com/logout",
			}),
		);
		let taken = await post(routes.admin.clientEdit.action.href({ clientId: other.id }), {
			name: "Other",
			redirectUri: "https://other.example.com/callback",
			logoutUri: "https://other.example.com/logout",
			resourceUri: "https://client.example.com/mcp",
		});
		expect(await taken.text()).toContain("Another client already uses this MCP address.");

		await post(edit, { ...registration, resourceUri: "" });
		expect((await app.models.clients.find(fixtures.clientId))?.resource_uri).toBeNull();
	});

	test("POST sets and clears how old a sign-in may be, and refuses a limit not offered", async () => {
		let registration = {
			name: "Example",
			redirectUri: "https://client.example.com/callback",
			logoutUri: "https://client.example.com/logout",
		};
		let edit = routes.admin.clientEdit.action.href({ clientId: fixtures.clientId });

		await post(edit, { ...registration, signInMaxAge: "604800" });
		let client = await app.models.clients.find(fixtures.clientId);
		expect(client?.sign_in_max_age).toBe(604_800);
		expect(await (await get(edit)).text()).toMatch(/<option[^>]*value="604800"[^>]*\sselected/);
		let detail = routes.admin.client.index.href({ clientId: fixtures.clientId });
		expect(await (await get(detail)).text()).toContain("After 7 days");

		expect((await post(edit, { ...registration, signInMaxAge: "5" })).status).toBe(400);

		await post(edit, { ...registration, signInMaxAge: "" });
		expect((await app.models.clients.find(fixtures.clientId))?.sign_in_max_age).toBeNull();
	});

	test("POST re-renders with a 400 and changes nothing when the name is empty", async () => {
		let response = await post(
			routes.admin.clientEdit.action.href({ clientId: fixtures.clientId }),
			{
				name: "",
				redirectUri: "https://client.example.com/callback",
				logoutUri: "https://client.example.com/logout",
			},
		);

		expect(response.status).toBe(400);
		expect((await app.models.clients.find(fixtures.clientId))?.name).toBe("Client App");
	});

	test("POST reports a redirect URI another client already uses, changing nothing", async () => {
		await post(routes.admin.clientNew.action.href(), VALID_CLIENT);

		let response = await post(
			routes.admin.clientEdit.action.href({ clientId: fixtures.clientId }),
			{
				name: "Typed Name",
				redirectUri: VALID_CLIENT.redirectUri,
				logoutUri: "https://client.example.com/logout",
			},
		);

		expect(response.status).toBe(400);
		expect(await response.text()).toContain("Another client already uses this redirect URI.");

		let client = await app.models.clients.find(fixtures.clientId);
		expect(client?.name).toBe("Client App");
	});

	test("POST keeps what was typed when refused", async () => {
		let response = await post(
			routes.admin.clientEdit.action.href({ clientId: fixtures.clientId }),
			{
				name: "",
				redirectUri: "https://typed.example.com/callback",
				logoutUri: "https://client.example.com/logout",
			},
		);
		let html = await response.text();

		expect(html).toContain('value="https://typed.example.com/callback"');
		expect(html).not.toContain('value="Client App"');
		expect(html).not.toMatch(/<input[^>]*name="frontchannelLogoutSessionRequired"[^>]*\schecked/);
	});

	test("POST says how to fix each refused logout channel", async () => {
		let response = await post(
			routes.admin.clientEdit.action.href({ clientId: fixtures.clientId }),
			{
				name: "Client App",
				redirectUri: "https://client.example.com/callback",
				logoutUri: "https://client.example.com/logout",
				backchannelLogoutUri: "nope",
				frontchannelLogoutUri: "nope",
			},
		);
		let html = await response.text();

		expect(response.status).toBe(400);
		expect(html.split("Enter a full web address, or leave this empty.")).toHaveLength(3);
		expect(html).not.toContain("Enter a name.");
		expect(html).not.toContain("Expected");
	});

	test("GET answers 404 for a client that does not exist", async () => {
		let response = await get(
			routes.admin.clientEdit.index.href({ clientId: "00000000-0000-0000-0000-000000000000" }),
		);

		expect(response.status).toBe(404);
	});
});

/**
 * The account area signs in through this registration, so editing or deleting it would
 * lock every subject out of their own account. The policy guards it from every role, and
 * each page offers only what its action would carry out.
 */
describe("this server's own client", () => {
	beforeEach(async () => {
		unwrap(await app.models.clients.ensureAuthServerClient(new URL(ORIGIN)));
	});

	test("its detail page offers no way to change its secrets, and a post changes none", async () => {
		let detail = routes.admin.client.action.href({ clientId: AUTH_SERVER_CLIENT_ID });
		unwrap(await app.models.clientSecrets.issue(AUTH_SERVER_CLIENT_ID, "Second"));
		let before = await app.models.clientSecrets.listByClient(AUTH_SERVER_CLIENT_ID);

		let html = await (await get(detail)).text();
		expect(html).toContain("Second");
		expect(html).not.toContain("create-secret");
		expect(html).not.toContain("revoke-secret");

		for (let body of [
			{ intent: "create-secret", name: "Third" },
			{ intent: "create-secret", name: "" },
			{ intent: "revoke-secret", secretId: before[0]!.id },
		] as Record<string, string>[]) {
			let response = await post(detail, body);
			expect(response.status).toBe(303);
			expect(response.headers.get("location")).toBe(detail);
		}
		expect(await app.models.clientSecrets.listByClient(AUTH_SERVER_CLIENT_ID)).toEqual(before);
	});

	test("its detail page offers neither edit nor delete", async () => {
		let response = await get(routes.admin.client.index.href({ clientId: AUTH_SERVER_CLIENT_ID }));
		let html = await response.text();

		expect(response.status).toBe(200);
		expect(html).not.toContain(
			routes.admin.clientEdit.index.href({ clientId: AUTH_SERVER_CLIENT_ID }),
		);
		expect(html).not.toContain(`delete-client-${AUTH_SERVER_CLIENT_ID}`);
	});

	test("the list offers edit and delete on every row but its own", async () => {
		let html = await (await get(routes.admin.clients.index.href())).text();

		expect(html).toContain(routes.admin.clientEdit.index.href({ clientId: fixtures.clientId }));
		expect(html).toContain(`delete-client-${fixtures.clientId}`);
		expect(html).not.toContain(
			routes.admin.clientEdit.index.href({ clientId: AUTH_SERVER_CLIENT_ID }),
		);
		expect(html).not.toContain(`delete-client-${AUTH_SERVER_CLIENT_ID}`);
	});

	test("a deletion names the client it is about to remove", async () => {
		let list = await (await get(routes.admin.clients.index.href())).text();
		let detail = await (
			await get(routes.admin.client.index.href({ clientId: fixtures.clientId }))
		).text();

		expect(list).toContain("Delete Client App?");
		expect(detail).toContain("Delete Client App?");
	});

	test("the list marks its own row as read-only", async () => {
		let html = await (await get(routes.admin.clients.index.href())).text();

		expect(html.split("Read-only")).toHaveLength(2);
	});

	test("GET edit sends the admin back to its detail page", async () => {
		let response = await get(
			routes.admin.clientEdit.index.href({ clientId: AUTH_SERVER_CLIENT_ID }),
		);

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe(
			routes.admin.client.index.href({ clientId: AUTH_SERVER_CLIENT_ID }),
		);
	});

	test("POST edit changes nothing", async () => {
		let response = await post(
			routes.admin.clientEdit.action.href({ clientId: AUTH_SERVER_CLIENT_ID }),
			VALID_CLIENT,
		);
		let client = await app.models.clients.find(AUTH_SERVER_CLIENT_ID);

		expect(response.status).toBe(303);
		expect(client?.name).toBe(AUTH_SERVER_NAME);
	});

	test("POST delete on its detail page leaves it registered", async () => {
		let response = await post(
			routes.admin.client.action.href({ clientId: AUTH_SERVER_CLIENT_ID }),
			{ intent: "delete" },
		);

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe(
			routes.admin.client.index.href({ clientId: AUTH_SERVER_CLIENT_ID }),
		);
		expect(await app.models.clients.find(AUTH_SERVER_CLIENT_ID)).not.toBeNull();
	});

	test("POST delete from the list leaves it and its consents in place", async () => {
		unwrap(await app.models.grants.findOrCreate(fixtures.subjectId, AUTH_SERVER_CLIENT_ID));

		let response = await post(routes.admin.clients.action.href(), {
			intent: "delete",
			clientId: AUTH_SERVER_CLIENT_ID,
		});

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe(routes.admin.clients.index.href());
		expect(await app.models.clients.find(AUTH_SERVER_CLIENT_ID)).not.toBeNull();
		expect(await app.models.grants.countByClientId(AUTH_SERVER_CLIENT_ID)).toBe(1);
	});
});
