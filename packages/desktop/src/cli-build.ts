/**
 * The `sdxc-desktop build` handler and the build steps `dev` reuses: bundles the server
 * and browser entries into `Resources`, writes `Info.plist` and `app.json`, makes the
 * icon, compiles the Swift host, builds widgets, and signs the bundle last.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { cp, mkdir, mkdtemp, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import type { AnyCommandContext, ExitError } from "@sdxc/cli";
import type { Result } from "@sdxc/result";

import { createCommand, exit, success } from "@sdxc/cli";
import { isFailure, wrap } from "@sdxc/result";

import type { IntentSources } from "./build-intents.js";
import type { LocalizedBuild } from "./build-localization.js";
import type { NativeSources } from "./build-native-modules.js";
import type { AppConfig, Capability, Runtime } from "./config.js";
import type { ProvisioningProfile } from "./provisioning-profile.js";

import {
	bunCompileStep,
	bunEntrySource,
	helperEntitlements,
	helperPath,
	helperSignStep,
} from "./build-bun-runtime.js";
import {
	buildIntentMetadata,
	INTENTS_MODULE,
	intentProblem,
	writeIntentSources,
} from "./build-intents.js";
import { localeResources, localizeConfig, widgetResources } from "./build-localization.js";
import { readNativeSources, writeAppModules } from "./build-native-modules.js";
import { appEntitlements, buildWidgets, swiftFiles } from "./build-widgets.js";
import {
	capabilityConditions,
	capabilityEntitlements,
	capabilityProblem,
	keychainGroupEntitlements,
	keychainGroupProblem,
	profileProblem,
} from "./capabilities.js";
import { DESKTOP_COMMANDS } from "./cli-contract.js";
import { entitlementsPlist } from "./entitlements.js";
import { buildIcon } from "./icon.js";
import { infoPlist } from "./info-plist.js";
import { loadConfig, settingsProblem } from "./load-config.js";
import { appJson, navigationProblem } from "./navigation-config.js";
import { permissionConditions, permissionEntitlements, sandboxEntitlements } from "./privacy.js";
import {
	findProfile,
	identityKind,
	profileEntitlements,
	readProfile,
} from "./provisioning-profile.js";
import { serverBundleStep, serverEntrySource, serverPage } from "./server-bundle.js";
import {
	APP_STORE_KINDS,
	findIdentity,
	keychainIdentity,
	resolveIdentity,
} from "./signing-identity.js";

/** The Swift host and the server page, shipped beside `dist/` in `templates/`. */
const HOST_DIR = fileURLToPath(new URL("../templates/host/", import.meta.url));
/** Swift the host and the widget extension both compile: the view tree renderer. */
const SHARED_DIR = fileURLToPath(new URL("../templates/shared/", import.meta.url));

/** The oldest macOS the host's AppKit and WebKit calls run on. */
export const MINIMUM_SYSTEM_VERSION = "14.0";

/** A name macOS accepts as both a bundle and an executable name. */
const APP_NAME = /^[A-Za-z0-9][A-Za-z0-9 ._-]*$/;

/** `bun build` flags every browser bundle shares: ES modules split into chunks. */
const BROWSER_BUNDLE = ["--target=browser", "--format=esm", "--splitting"];

/** The `.icns` file's name in `Resources`, without its extension. */
const ICON_NAME = "AppIcon";

/** A failed step's exit, or `null` when the step succeeded. */
export type StepOutcome = ReturnType<typeof exit> | null;

/** The flags `build` and `dev` share, as the handler reads them. */
export interface BuildFlags {
	config?: string | undefined;
	name?: string | undefined;
	identifier?: string | undefined;
	version?: string | undefined;
	client: string[];
	stylesheet: string[];
	public?: string | undefined;
	icon?: string | undefined;
	universal: boolean;
	sign?: string | undefined;
	out: string;
	/** Sandboxes the app, embeds `profile` and signs it for the Mac App Store; `build` only. */
	appStore?: boolean | undefined;
	/** The provisioning profile to embed: required for the App Store and for capabilities. */
	profile?: string | undefined;
}

/** The paths one build writes. */
export interface Layout {
	app: string;
	resources: string;
	server: string;
	assets: string;
	executable: string;
	/** The `bun` runtime's server executable, which the host starts in place of the server view. */
	helper: string;
}

/** Where the app is headed, which decides its sandbox, profile and signing identity. */
export interface Distribution {
	appStore: boolean;
	/** Runs the app in the App Sandbox: always for the App Store, else when the config asks. */
	sandbox: boolean;
	/** The embedded provisioning profile, which App Store builds and capabilities need. */
	profile: ProvisioningProfile | null;
}

/** The languages a localized build ships and the files each adds to the bundle. */
export interface PlannedLocalization {
	/** The development region, whose labels `Info.plist` and the generated Swift carry. */
	source: string;
	/** Every shipped language, the source first. */
	locales: string[];
	/** Files for the app's `Contents/Resources`, by path from it. */
	resources: Record<string, string>;
	/** Files for the widget extension's `Contents/Resources`, by path from it. */
	widgets: Record<string, string>;
}

/** Everything a build needs, with every path absolute and every default resolved. */
export interface BuildPlan {
	name: string;
	identifier: string;
	version: string;
	/**
	 * The validated config with the flags' name, identifier and version applied, or `null`; a
	 * localized config carries its source language's labels.
	 */
	config: AppConfig | null;
	/** The languages the config ships, or `null` for a config without `localization`. */
	localization: PlannedLocalization | null;
	/** The folder paths in the config resolve from: the config's own, else the working directory. */
	configDir: string;
	server: string;
	clients: string[];
	stylesheets: string[];
	publicDir: string | undefined;
	icon: string | undefined;
	architectures: string[];
	/** Where the router runs: the hidden WebKit view, or the bundled Bun executable. */
	runtime: Runtime;
	/** The app's own Swift from `native.sources`, or `null` when it has none. */
	native: NativeSources | null;
	/** The codesign identity, `"-"` for ad hoc, or `undefined` to pick one from the keychain. */
	identity: string | undefined;
	distribution: Distribution;
	layout: Layout;
}

/**
 * Builds the app in order and stops at the first failing step: a missing or invalid
 * input exits 2 before anything is written, a failing bundler, compiler or signer exits 1.
 */
export default createCommand(DESKTOP_COMMANDS.build, async (ctx) => {
	let planned = await planBuild(ctx, ctx.arguments.server, ctx.flags);
	if (isFailure(planned)) return planned;
	let plan = planned.data;
	let built = await buildApp(ctx, plan);
	if (built !== null) return built;

	if (ctx.flags.json) {
		let { app, executable } = plan.layout;
		let { name, identifier, version } = plan;
		ctx.stdout(`${JSON.stringify({ app, executable, name, identifier, version })}\n`);
	} else {
		ctx.stderr(`Built ${plan.layout.app}\n`);
	}
	return success();
});

/**
 * Resolves the flags and the config into a plan, checking every input exists first.
 * Flags win over the config, so one config serves several builds (a beta identifier).
 */
export async function planBuild(
	ctx: AnyCommandContext,
	serverEntry: string,
	flags: BuildFlags,
): Promise<Result<BuildPlan, ExitError>> {
	let config: AppConfig | null = null;
	let languages: LocalizedBuild | null = null;
	let configDir = ctx.cwd;
	if (flags.config !== undefined) {
		let file = resolve(ctx.cwd, flags.config);
		if (!(await isFile(file))) return exit(2, `Cannot read ${file}`);
		let loaded = await loadConfig(ctx, file);
		if (isFailure(loaded)) return exit(2, loaded.error.message);
		let localized = localizeConfig(loaded.data);
		if (isFailure(localized)) return exit(2, localized.error.message);
		languages = localized.data;
		config = languages?.locales[0]?.config ?? loaded.data;
		configDir = dirname(file);
		let problem =
			intentProblem(config) ??
			capabilityProblem(config) ??
			settingsProblem(config) ??
			navigationProblem(config);
		if (problem !== null) return exit(2, problem);
	}
	let hostFiles = await wrap(() => readdir(HOST_DIR));
	let native = await readNativeSources(
		config,
		configDir,
		isFailure(hostFiles) ? [] : hostFiles.data,
	);
	if (isFailure(native)) return exit(2, native.error.message);

	let name = flags.name ?? config?.name;
	if (name === undefined) return exit(2, "--name is required without --config");
	if (!APP_NAME.test(name)) {
		return exit(
			2,
			`The name ${JSON.stringify(name)} must start with a letter or digit and use only letters, digits, spaces, dots, dashes and underscores`,
		);
	}
	let identifier = flags.identifier ?? config?.identifier ?? `dev.sdxc.desktop.${slug(name)}`;
	let version = flags.version ?? config?.version ?? "0.0.1";

	let server = resolve(ctx.cwd, serverEntry);
	let clients = flags.client.map((file) => resolve(ctx.cwd, file));
	let stylesheets = flags.stylesheet.map((file) => resolve(ctx.cwd, file));
	let publicDir = flags.public === undefined ? undefined : resolve(ctx.cwd, flags.public);
	let icon = iconPath(ctx.cwd, flags.icon, configDir, config?.icon);
	for (let input of [server, ...clients, ...stylesheets, ...(icon === undefined ? [] : [icon])]) {
		if (!(await isFile(input))) return exit(2, `Cannot read ${input}`);
	}
	if (publicDir !== undefined && !(await isDirectory(publicDir))) {
		return exit(2, `Cannot read the folder ${publicDir}`);
	}
	let distributed = await planDistribution(ctx, flags, config, identifier);
	if (isFailure(distributed)) return distributed;
	let { capabilities } = distributed.data;
	/** A language's config with the flags and the kept capabilities applied, as the bundle carries it. */
	let finish = (resolved: AppConfig): AppConfig =>
		withCapabilities({ ...resolved, name, identifier, version }, capabilities);
	let localization = planLocalization(languages, finish);
	if (isFailure(localization)) return exit(2, localization.error.message);

	return success({
		name,
		identifier,
		version,
		config: config === null ? null : finish(config),
		localization: localization.data,
		configDir,
		server,
		clients,
		stylesheets,
		publicDir,
		icon,
		architectures: flags.universal ? ["arm64", "x86_64"] : [architecture()],
		runtime: config?.runtime ?? "webkit",
		native: native.data,
		identity: distributed.data.identity,
		distribution: distributed.data.distribution,
		layout: layoutFor(resolve(ctx.cwd, flags.out), name),
	});
}

/** The files each shipped language adds, from its config finished by `finish`, or `null` unlocalized. */
function planLocalization(
	languages: LocalizedBuild | null,
	finish: (config: AppConfig) => AppConfig,
): Result<PlannedLocalization | null, Error> {
	if (languages === null) return success(null);
	let finished: LocalizedBuild = {
		source: languages.source,
		locales: languages.locales.map((locale) => ({ ...locale, config: finish(locale.config) })),
	};
	let resources = localeResources(finished);
	if (isFailure(resources)) return resources;
	let widgets = widgetResources(finished);
	if (isFailure(widgets)) return widgets;
	return success({
		source: languages.source,
		locales: languages.locales.map(({ locale }) => locale),
		resources: resources.data,
		widgets: widgets.data,
	});
}

/** What {@link planDistribution} settles: where the app goes, its signer, and the capabilities it keeps. */
interface PlannedDistribution {
	distribution: Distribution;
	identity: string | undefined;
	/** The config's capabilities, or none when no installed profile grants them. */
	capabilities: Capability[];
}

/**
 * The distribution `--app-store` and the config ask for, and the identity it signs with.
 * An App Store build needs a category, a profile for this identifier and an Apple-issued
 * App Store certificate; widgets and `updateFeed` stay out, the App Store installing updates.
 * A direct build embeds `--profile`, else an installed profile its capabilities need.
 */
async function planDistribution(
	ctx: AnyCommandContext,
	flags: BuildFlags,
	config: AppConfig | null,
	identifier: string,
): Promise<Result<PlannedDistribution, ExitError>> {
	let sandbox = config?.sandbox === true;
	let capabilities = [...new Set(config?.capabilities ?? [])];
	let needs: ProfileNeeds = { capabilities, groups: config?.keychainGroups ?? [] };
	if (flags.appStore !== true) {
		if (flags.profile === undefined && (capabilities.length > 0 || needs.groups.length > 0)) {
			return success(await installedDirectProfile(ctx, flags, identifier, sandbox, needs));
		}
		let profile = await directProfile(ctx, flags, identifier);
		if (isFailure(profile)) return profile;
		let problem = needsProblem(needs, profile.data);
		if (problem !== null) return exit(2, problem);
		return success({
			distribution: { appStore: false, sandbox, profile: profile.data },
			identity: flags.sign,
			capabilities,
		});
	}
	if (config?.category === undefined) {
		return exit(2, "--app-store needs a config with a category, which App Store Connect requires");
	}
	if (Object.keys(config.widgets ?? {}).length > 0) {
		return exit(2, "--app-store builds cannot include widgets yet; remove them from the config");
	}
	if (config.updateFeed !== undefined) {
		return exit(2, "--app-store builds update through the App Store; remove updateFeed");
	}
	if (flags.sign === "-") return exit(2, "--app-store cannot sign ad hoc");
	if (flags.profile === undefined) {
		return installedAppStoreProfile(ctx, flags, identifier, needs);
	}
	let file = resolve(ctx.cwd, flags.profile);
	if (!(await isFile(file))) return exit(2, `Cannot read ${file}`);
	let profile = await readProfile(ctx, file, identifier);
	if (isFailure(profile)) return exit(2, profile.error.message);
	let problem = needsProblem(needs, profile.data);
	if (problem !== null) return exit(2, problem);
	let identity = flags.sign ?? (await findIdentity(ctx, APP_STORE_KINDS))?.hash;
	if (identity === undefined) {
		return exit(
			2,
			"The keychain has no Apple Distribution certificate; pass --sign or add one in Xcode",
		);
	}
	return success({
		distribution: { appStore: true, sandbox: true, profile: profile.data },
		identity,
		capabilities,
	});
}

/**
 * A direct build's installed profile for its capabilities, found for the signing identity.
 * Without one, the build warns and leaves the capabilities out, so their modules answer
 * `undeclared` and the app still builds on a Mac that has no profile for it.
 */
async function installedDirectProfile(
	ctx: AnyCommandContext,
	flags: BuildFlags,
	identifier: string,
	sandbox: boolean,
	needs: ProfileNeeds,
): Promise<PlannedDistribution> {
	let { capabilities } = needs;
	let identity = await resolveIdentity(ctx, flags.sign);
	let profile =
		identity === null
			? null
			: await findProfile(ctx, ctx.env["HOME"], {
					identifier,
					identity,
					kind: identityKind(identity),
					fits: (candidate) => needsProblem(needs, candidate) === null,
				});
	if (identity === null || profile === null) {
		ctx.stderr(
			`Built without ${neededNames(needs)}: no installed provisioning profile grants them for ${identifier}\n`,
		);
		return {
			distribution: { appStore: false, sandbox, profile: null },
			identity: flags.sign,
			capabilities: [],
		};
	}
	ctx.stderr(`Using the provisioning profile ${profile.name}\n`);
	return {
		distribution: { appStore: false, sandbox, profile },
		identity: identity.hash,
		capabilities,
	};
}

/** An App Store build's installed profile, found for its distribution certificate. */
async function installedAppStoreProfile(
	ctx: AnyCommandContext,
	flags: BuildFlags,
	identifier: string,
	needs: ProfileNeeds,
): Promise<Result<PlannedDistribution, ExitError>> {
	let { capabilities } = needs;
	let identity = await resolveIdentity(ctx, flags.sign, APP_STORE_KINDS);
	let profile =
		identity === null
			? null
			: await findProfile(ctx, ctx.env["HOME"], {
					identifier,
					identity,
					kind: "app-store",
					fits: (candidate) => needsProblem(needs, candidate) === null,
				});
	if (identity === null || profile === null) {
		return exit(
			2,
			`--app-store needs --profile <file>; no installed Mac App Store profile covers ${identifier}`,
		);
	}
	ctx.stderr(`Using the provisioning profile ${profile.name}\n`);
	return success({
		distribution: { appStore: true, sandbox: true, profile },
		identity: identity.hash,
		capabilities,
	});
}

/** `config` with the capabilities the build keeps, leaving the key out when the config had none. */
function withCapabilities(config: AppConfig, capabilities: Capability[]): AppConfig {
	if (config.capabilities === undefined) return config;
	return { ...config, capabilities };
}

/**
 * The Developer ID or development profile `--profile` names for a direct build, or `null`
 * without one. An ad hoc signature carries no team, so it cannot use a profile.
 */
async function directProfile(
	ctx: AnyCommandContext,
	flags: BuildFlags,
	identifier: string,
): Promise<Result<ProvisioningProfile | null, ExitError>> {
	if (flags.profile === undefined) return success(null);
	if (flags.sign === "-") return exit(2, "--profile cannot sign ad hoc; pass --sign <identity>");
	let file = resolve(ctx.cwd, flags.profile);
	if (!(await isFile(file))) return exit(2, `Cannot read ${file}`);
	let profile = await readProfile(ctx, file, identifier);
	if (isFailure(profile)) return exit(2, profile.error.message);
	return success(profile.data);
}

/** Writes the whole app from scratch: bundles, metadata, icon, host, widgets, signature. */
export async function buildApp(ctx: AnyCommandContext, plan: BuildPlan): Promise<StepOutcome> {
	let { layout } = plan;
	let prepared = await wrap(async () => {
		await rm(layout.app, { recursive: true, force: true });
		await mkdir(plan.runtime === "bun" ? dirname(layout.helper) : layout.server, {
			recursive: true,
		});
		await mkdir(layout.assets, { recursive: true });
		await mkdir(join(layout.app, "Contents", "MacOS"), { recursive: true });
	});
	if (isFailure(prepared)) return exit(1, `Cannot write ${layout.app}: ${prepared.error.message}`);
	let scratch = await wrap(() => mkdtemp(join(tmpdir(), "sdxc-desktop-build-")));
	if (isFailure(scratch)) return exit(1, `Cannot make a scratch folder: ${scratch.error.message}`);

	let outcome = await buildInto(ctx, plan, scratch.data);
	await wrap(() => rm(scratch.data, { recursive: true, force: true }));
	return outcome;
}

/** The steps after the folders exist, using `scratch` for intermediate files. */
async function buildInto(
	ctx: AnyCommandContext,
	plan: BuildPlan,
	scratch: string,
): Promise<StepOutcome> {
	let bundled = await bundle(ctx, plan);
	if (bundled !== null) return bundled;
	let described = await writeMetadata(plan);
	if (described !== null) return described;
	if (plan.icon !== undefined) {
		let icon = await buildIcon(
			ctx,
			plan.icon,
			join(plan.layout.resources, `${ICON_NAME}.icns`),
			scratch,
		);
		if (icon !== null) return icon;
	}

	let sdk = await ctx.exec(["xcrun", "--sdk", "macosx", "--show-sdk-path"], { stdio: "collect" });
	if (isFailure(sdk)) return exit(1, `Cannot find the macOS SDK: ${sdk.error.message}`);
	let sdkPath = sdk.data.stdout.trim();
	let identity = plan.identity ?? (await keychainIdentity(ctx));
	let written = await writeIntentSources(plan.config, scratch);
	if (isFailure(written)) return written;
	let intents = written.data;
	let app = plan.native === null ? null : await writeAppModules(plan.native, scratch);
	if (app !== null && isFailure(app)) {
		return exit(1, `Cannot write the app's modules: ${app.error.message}`);
	}
	let appSwift = app === null ? { sources: [], flags: [] } : app.data;
	let compiled = await compileHost(ctx, plan, sdkPath, scratch, intents, appSwift);
	if (compiled !== null) return compiled;
	let sources = await hostSources(intents, appSwift.sources);
	if (intents !== null && !isFailure(sources)) {
		let metadata = await buildIntentMetadata(ctx, {
			resources: plan.layout.resources,
			sdk: sdkPath,
			architecture: plan.architectures[0] ?? architecture(),
			minimumSystemVersion: MINIMUM_SYSTEM_VERSION,
			sources: sources.data,
			intents,
			scratch,
		});
		if (metadata !== null) return metadata;
	}

	if (plan.config !== null) {
		let widgets = await buildWidgets(ctx, {
			app: plan.layout.app,
			config: plan.config,
			configDir: plan.configDir,
			identifier: plan.identifier,
			sdk: sdkPath,
			architectures: plan.architectures,
			minimumSystemVersion: MINIMUM_SYSTEM_VERSION,
			identity,
			version: plan.version,
			localization: plan.localization,
		});
		if (widgets !== null) return widgets;
	}
	return sign(ctx, plan, identity, scratch);
}

/**
 * Bundles the server entry (or compiles it into the Bun helper), browser entries and
 * stylesheets, and copies the public folder and the server page, over whatever the app's
 * `Resources` already hold.
 */
export async function bundle(ctx: AnyCommandContext, plan: BuildPlan): Promise<StepOutcome> {
	let { layout } = plan;
	let bun = plan.runtime === "bun";
	let generated = await wrap(async () => {
		let folder = await mkdtemp(join(tmpdir(), "sdxc-desktop-server-"));
		let entry = join(folder, "server.ts");
		await writeFile(entry, bun ? bunEntrySource(plan.server) : serverEntrySource(plan.server));
		return { folder, entry };
	});
	if (isFailure(generated))
		return exit(1, `Cannot write the server entry: ${generated.error.message}`);
	let asyncContext = plan.config?.runtime !== "bun" && plan.config?.server?.asyncContext !== false;
	let server = bun
		? await compileHelper(ctx, plan, generated.data.entry, generated.data.folder)
		: await run(ctx, serverBundleStep(generated.data.entry, layout.server, { asyncContext }));
	await rm(generated.data.folder, { recursive: true, force: true });
	if (server !== null) return server;
	let steps: (readonly string[])[] = [];
	if (plan.clients.length > 0) {
		steps.push(["bun", "build", ...plan.clients, ...BROWSER_BUNDLE, `--outdir=${layout.assets}`]);
	}
	if (plan.stylesheets.length > 0) {
		steps.push(["bun", "build", ...plan.stylesheets, `--outdir=${layout.assets}`]);
	}
	for (let step of steps) {
		let ran = await run(ctx, step);
		if (ran !== null) return ran;
	}
	let copied = await wrap(async () => {
		if (plan.publicDir !== undefined) {
			await cp(plan.publicDir, layout.assets, { recursive: true });
		}
		if (bun) return;
		await writeFile(
			join(layout.server, "index.html"),
			serverPage(await readFile(join(HOST_DIR, "index.html"), "utf8"), asyncContext),
		);
	});
	if (isFailure(copied)) return exit(1, `Cannot write ${layout.app}: ${copied.error.message}`);
	return null;
}

/**
 * Compiles the generated entry into the Bun helper, once per architecture, joining a
 * universal build's executables with `lipo` the way the host's slices are joined.
 */
async function compileHelper(
	ctx: AnyCommandContext,
	plan: BuildPlan,
	entry: string,
	scratch: string,
): Promise<StepOutcome> {
	let single = plan.architectures.length === 1;
	let slices: string[] = [];
	for (let arch of plan.architectures) {
		let output = single ? plan.layout.helper : join(scratch, `helper-${arch}`);
		let compiled = await run(ctx, bunCompileStep(entry, output, arch));
		if (compiled !== null) return compiled;
		slices.push(output);
	}
	if (single) return null;
	return run(ctx, ["lipo", "-create", ...slices, "-output", plan.layout.helper]);
}

/** Signs the Bun helper with its own entitlements, which the app's signature then seals. */
async function signHelper(
	ctx: AnyCommandContext,
	plan: BuildPlan,
	identity: string,
	scratch: string,
): Promise<StepOutcome> {
	let entitlements = join(scratch, "helper.entitlements");
	let written = await wrap(() =>
		writeFile(entitlements, entitlementsPlist(helperEntitlements(plan.distribution.sandbox))),
	);
	if (isFailure(written)) return exit(1, `Cannot write ${entitlements}: ${written.error.message}`);
	return run(ctx, helperSignStep(identity, entitlements, plan.layout.helper));
}

/**
 * Writes `Info.plist`, and `Resources/app.json` when the build has a config; a localized
 * build writes one `app.json` per language beside its `.strings` tables instead, so macOS
 * picks the system language's copy.
 */
async function writeMetadata(plan: BuildPlan): Promise<StepOutcome> {
	let { layout, config, localization } = plan;
	let written = await wrap(async () => {
		await writeFile(
			join(layout.app, "Contents", "Info.plist"),
			infoPlist({
				name: plan.name,
				executable: plan.name,
				identifier: plan.identifier,
				version: plan.version,
				minimumSystemVersion: MINIMUM_SYSTEM_VERSION,
				urlSchemes: config?.urlSchemes,
				fileTypes: config?.fileTypes,
				iconFile: plan.icon === undefined ? undefined : ICON_NAME,
				copyright: config?.copyright,
				category: config?.category,
				menuBarOnly: config?.menuBarOnly,
				permissions: config?.permissions,
				activities: config?.activities,
				services: config?.services,
				developmentRegion: localization?.source,
				localizations: localization?.locales,
			}),
		);
		if (localization !== null) {
			await writeFiles(layout.resources, localization.resources);
		} else if (config !== null) {
			await writeFile(
				join(layout.resources, "app.json"),
				`${JSON.stringify(appJson(config), null, 2)}\n`,
			);
		}
	});
	if (isFailure(written)) return exit(1, `Cannot write ${layout.app}: ${written.error.message}`);
	return null;
}

/** Writes each of `files`, by path from `folder`, making the folders it needs. */
export async function writeFiles(folder: string, files: Record<string, string>): Promise<void> {
	for (let [path, content] of Object.entries(files)) {
		let target = join(folder, path);
		await mkdir(dirname(target), { recursive: true });
		await writeFile(target, content);
	}
}

/**
 * Every Swift file in the host template and the shared one, each sorted, then the app's
 * own Swift and its generated registration, with the generated intents last.
 */
async function hostSources(
	intents: IntentSources | null,
	app: readonly string[],
): Promise<Result<string[], Error>> {
	return wrap(async () => {
		let files = [...(await swiftFiles(HOST_DIR)), ...(await swiftFiles(SHARED_DIR))];
		return intents === null ? [...files, ...app] : [...files, ...app, intents.source];
	});
}

/**
 * Compiles every Swift file in the host template, and the generated intents, into the
 * app's executable, once per architecture, joining a universal build's slices with `lipo`.
 * The first architecture's compile also emits the constant values the intents' metadata needs.
 */
async function compileHost(
	ctx: AnyCommandContext,
	plan: BuildPlan,
	sdk: string,
	scratch: string,
	intents: IntentSources | null,
	app: { sources: string[]; flags: string[] },
): Promise<StepOutcome> {
	let sources = await hostSources(intents, app.sources);
	if (isFailure(sources)) return exit(1, `Cannot read the host sources: ${sources.error.message}`);

	let single = plan.architectures.length === 1;
	let slices: string[] = [];
	for (let [index, arch] of plan.architectures.entries()) {
		let output = single ? plan.layout.executable : join(scratch, `host-${arch}`);
		let intentFlags =
			intents === null
				? []
				: ["-module-name", INTENTS_MODULE, ...(index === 0 ? intents.flags : [])];
		let compiled = await run(ctx, [
			"swiftc",
			"-target",
			`${arch}-apple-macosx${MINIMUM_SYSTEM_VERSION}`,
			"-sdk",
			sdk,
			"-O",
			"-whole-module-optimization",
			"-framework",
			"Cocoa",
			"-framework",
			"WebKit",
			...permissionConditions(plan.config?.permissions),
			...capabilityConditions(plan.config?.capabilities),
			...app.flags,
			...intentFlags,
			"-o",
			output,
			...sources.data,
		]);
		if (compiled !== null) return compiled;
		slices.push(output);
	}
	if (single) return null;
	return run(ctx, ["lipo", "-create", ...slices, "-output", plan.layout.executable]);
}

/**
 * Signs the app with its entitlements, after every nested bundle was signed, then
 * verifies the signature. A real identity adds a secure timestamp and the hardened
 * runtime, both of which notarization requires.
 */
async function sign(
	ctx: AnyCommandContext,
	plan: BuildPlan,
	identity: string,
	scratch: string,
): Promise<StepOutcome> {
	let entitlements = join(scratch, "app.entitlements");
	let granted = {
		...(plan.config === null ? {} : appEntitlements(plan.config, plan.identifier)),
		...distributionEntitlements(plan),
	};
	let { profile } = plan.distribution;
	let written = await wrap(async () => {
		await writeFile(entitlements, entitlementsPlist(granted));
		if (profile !== null) {
			await cp(profile.path, join(plan.layout.app, "Contents", "embedded.provisionprofile"));
		}
	});
	if (isFailure(written)) return exit(1, `Cannot write ${entitlements}: ${written.error.message}`);
	if (plan.runtime === "bun") {
		let helper = await signHelper(ctx, plan, identity, scratch);
		if (helper !== null) return helper;
	}
	let adHoc = identity === "-";
	let signed = await run(ctx, [
		"codesign",
		"--force",
		...(adHoc ? [] : ["--timestamp", "--options", "runtime"]),
		"--entitlements",
		entitlements,
		"--sign",
		identity,
		plan.layout.app,
	]);
	if (signed !== null) return signed;
	return run(ctx, ["codesign", "--verify", "--deep", "--strict", plan.layout.app]);
}

/**
 * The entitlements the declared permissions, the sandbox, the profile and the capabilities
 * add: a sandboxed app gets the App Sandbox set, any other app only its permissions' access.
 */
export function distributionEntitlements(
	plan: Pick<BuildPlan, "config" | "distribution">,
): Record<string, unknown> {
	let { sandbox, profile } = plan.distribution;
	let permissions = plan.config?.permissions;
	return {
		...(sandbox ? sandboxEntitlements({ permissions }) : permissionEntitlements(permissions)),
		...(profile === null ? {} : profileEntitlements(profile)),
		...(profile === null ? {} : capabilityEntitlements(plan.config?.capabilities)),
		...(profile === null ? {} : keychainGroupEntitlements(plan.config?.keychainGroups, profile)),
	};
}

/** What the signature needs a provisioning profile for: capabilities and keychain groups. */
interface ProfileNeeds {
	capabilities: Capability[];
	groups: readonly string[];
}

/** Why `profile` cannot sign `needs`, or `null` when it grants all of them. */
function needsProblem(needs: ProfileNeeds, profile: ProvisioningProfile | null): string | null {
	return profileProblem(needs.capabilities, profile) ?? keychainGroupProblem(needs.groups, profile);
}

/** The capabilities and keychain groups in `needs`, listed for a message. */
function neededNames(needs: ProfileNeeds): string {
	let groups = needs.groups.map((group) => `keychain group ${group}`);
	return [...needs.capabilities, ...groups].join(", ");
}

/** Runs one step with its output on stderr, answering the exit to return when it fails. */
async function run(ctx: AnyCommandContext, command: readonly string[]): Promise<StepOutcome> {
	let ran = await ctx.exec(command, { stdio: "stderr" });
	if (isFailure(ran)) {
		return exit(1, `${command.slice(0, 2).join(" ")} failed: ${ran.error.message}`);
	}
	return null;
}

/** The icon `--icon` names from the working directory, else the config's from its folder. */
function iconPath(
	cwd: string,
	flag: string | undefined,
	configDir: string,
	configured: string | undefined,
): string | undefined {
	if (flag !== undefined) return resolve(cwd, flag);
	if (configured !== undefined) return resolve(configDir, configured);
	return undefined;
}

/** Where everything in `<out>/<name>.app` goes. */
function layoutFor(out: string, name: string): Layout {
	let app = join(out, `${name}.app`);
	let resources = join(app, "Contents", "Resources");
	return {
		app,
		resources,
		server: join(resources, "server"),
		assets: join(resources, "assets"),
		executable: join(app, "Contents", "MacOS", name),
		helper: helperPath(app, name),
	};
}

/** The machine's architecture as `swiftc -target` spells it. */
function architecture(): string {
	return process.arch === "x64" ? "x86_64" : "arm64";
}

/** `name` lowercased with runs of anything else turned into one dash, for the identifier. */
function slug(name: string): string {
	return name
		.toLowerCase()
		.replaceAll(/[^a-z0-9]+/g, "-")
		.replaceAll(/^-|-$/g, "");
}

async function isFile(path: string): Promise<boolean> {
	let found = await wrap(() => stat(path));
	return !isFailure(found) && found.data.isFile();
}

async function isDirectory(path: string): Promise<boolean> {
	let found = await wrap(() => stat(path));
	return !isFailure(found) && found.data.isDirectory();
}
