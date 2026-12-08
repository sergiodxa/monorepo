/**
 * The `sdxc-desktop` command line as a contract: `build` makes a signed `.app`, `dev`
 * rebuilds it as it changes, `package` wraps it for download or the App Store, `notarize`
 * and `upload` send a package to Apple. Help, usage errors and typed flags come from here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "@remix-run/data-schema";
import { argument, command, commands, flag } from "@sdxc/cli";

/** The flags `build` and `dev` share, since `dev` starts with the same build. */
const BUILD_FLAGS = {
	config: flag.string("config", {
		valueName: "file",
		description:
			"A module whose default export is defineApp({ … }) from @sdxc/desktop/config; the flags below override it",
	}),
	name: flag.string("name", {
		valueName: "name",
		description:
			"The app's name: the window title, the menu and the .app folder. Required without --config",
	}),
	identifier: flag.string("identifier", {
		valueName: "id",
		description: "The bundle identifier. Defaults to the config's, else dev.sdxc.desktop.<name>",
	}),
	version: flag.string("app-version", {
		valueName: "version",
		description: "The version Finder shows. Defaults to the config's, else 0.0.1",
	}),
	client: flag
		.string("client", {
			valueName: "file",
			description: "A browser entry, bundled into /assets/ with its chunks; repeatable",
		})
		.multiple(),
	stylesheet: flag
		.string("stylesheet", {
			valueName: "file",
			description: "A stylesheet, bundled into /assets/ with its imports; repeatable",
		})
		.multiple(),
	public: flag.string("public", {
		valueName: "dir",
		description: "A folder copied into /assets/ as it is",
	}),
	icon: flag.string("icon", {
		valueName: "file",
		description:
			"A square PNG, 1024px or larger, made into the app icon. Overrides the config's icon",
	}),
	universal: flag.boolean("universal", {
		description: "Compile the host for both Apple silicon and Intel Macs",
	}),
	sign: flag.string("sign", {
		valueName: "identity",
		description:
			'The codesign identity, such as "Developer ID Application: …", or - to sign ad hoc. The default is the keychain\'s Apple Development certificate, else its Developer ID one, else ad hoc',
	}),
	out: flag.string("out", {
		default: "dist",
		valueName: "dir",
		description: "Where the .app is written",
	}),
	profile: flag.string("profile", {
		valueName: "file",
		description:
			"A provisioning profile (.provisionprofile) embedded in the app: the Mac App Store one --app-store requires, or a Developer ID or development one for an App ID with the config's capabilities enabled",
	}),
};

/** Every command `sdxc-desktop` takes. */
export const DESKTOP_COMMANDS = commands({
	description: "sdxc-desktop — run a Remix fetch router as a native macOS app inside WebKit",
	build: command({
		description:
			"Build and sign <out>/<name>.app from a server entry that calls serve(). Needs macOS with the Xcode command line tools (full Xcode for App Intents), and bun on PATH.",
		arguments: {
			server: argument(s.string(), {
				description: "The server entry, the module that calls serve() from @sdxc/desktop",
			}),
		},
		flags: {
			...BUILD_FLAGS,
			appStore: flag.boolean("app-store", {
				description:
					"Build for the Mac App Store: run in the App Sandbox, embed --profile, and sign with the keychain's Apple Distribution certificate unless --sign names one",
			}),
			json: flag.boolean("json", {
				description: "Print the result as JSON: { app, executable, name, identifier, version }",
			}),
		},
		examples: [
			"build bootstrap/server.ts --name Notes",
			"build bootstrap/server.ts --config config/app.ts --client bootstrap/browser.ts --stylesheet resources/app.css",
			'build bootstrap/server.ts --config config/app.ts --universal --sign "Developer ID Application: Example Inc. (TEAMID)"',
			"build bootstrap/server.ts --config config/app.ts --universal --app-store --profile Notes.provisionprofile",
			'build bootstrap/server.ts --config config/app.ts --sign "Developer ID Application: Example Inc. (TEAMID)" --profile Notes_Developer_ID.provisionprofile',
		],
	}),
	dev: command({
		description:
			"Build the app, open it with DESKTOP_DEBUG=1, and rebuild its bundles and reload its windows whenever a watched file changes. Ctrl-C quits the app.",
		arguments: {
			server: argument(s.string(), {
				description: "The server entry, the module that calls serve() from @sdxc/desktop",
			}),
		},
		flags: {
			...BUILD_FLAGS,
			watch: flag
				.string("watch", {
					valueName: "dir",
					description:
						"A folder whose changes rebuild the bundles; repeatable. Defaults to the working directory, minus --out, node_modules and dot folders",
				})
				.multiple(),
		},
		examples: ["dev bootstrap/server.ts --config config/app.ts --client bootstrap/browser.ts"],
	}),
	package: command({
		description:
			"Wrap a built .app in <name>-<version>.dmg, to install by dragging it to Applications, and <name>-<version>.zip, for notarization and update feeds; or, with --pkg, in a signed <name>-<version>.pkg for the Mac App Store",
		arguments: {
			app: argument(s.string(), { description: "The .app to package" }),
		},
		flags: {
			out: flag.string("out", {
				valueName: "dir",
				description: "Where the packages are written. Defaults to the .app's folder",
			}),
			pkg: flag.boolean("pkg", {
				description:
					"Write only a signed installer package that installs the app into /Applications, as App Store Connect takes it",
			}),
			installerSign: flag.string("installer-sign", {
				valueName: "identity",
				description:
					'The installer identity for --pkg, such as "3rd Party Mac Developer Installer: …". Defaults to the keychain\'s Mac App Store installer certificate, else its Developer ID Installer one',
			}),
			json: flag.boolean("json", {
				description:
					"Print the result as JSON: { app, name, version, dmg, zip: { path, sha256, size } }, or { app, name, version, pkg } with --pkg",
			}),
		},
		examples: [
			"package dist/Notes.app",
			"package dist/Notes.app --out release --json",
			"package dist/Notes.app --pkg --out release",
		],
	}),
	notarize: command({
		description:
			"Submit a .dmg, .zip or .app to Apple's notary service, wait for the verdict, and staple the ticket",
		arguments: {
			file: argument(s.string(), { description: "The .dmg, .zip or .app to submit" }),
		},
		flags: {
			keychainProfile: flag.string("keychain-profile", {
				valueName: "profile",
				description: "Credentials saved with `xcrun notarytool store-credentials`",
			}),
			appleId: flag.string("apple-id", {
				valueName: "email",
				description: "The Apple ID to submit as, with --team-id and --password-env",
			}),
			teamId: flag.string("team-id", {
				valueName: "id",
				description: "The developer team the Apple ID submits for",
			}),
			passwordEnv: flag.string("password-env", {
				valueName: "name",
				description: "The environment variable holding the Apple ID's app-specific password",
			}),
			staple: flag.string("staple", {
				valueName: "path",
				description:
					"What to staple the ticket to. Defaults to the submitted .dmg or .app; a .zip is never stapled",
			}),
			json: flag.boolean("json", {
				description: "Print the result as JSON: { file, id, status, stapled }",
			}),
		},
		examples: [
			"notarize dist/Notes-1.0.0.dmg --keychain-profile notary",
			"notarize dist/Notes-1.0.0.zip --apple-id me@example.com --team-id ABCDE12345 --password-env NOTARY_PASSWORD --staple dist/Notes.app",
		],
	}),
	upload: command({
		description:
			"Upload a signed .pkg to App Store Connect with `xcrun altool`, for TestFlight and App Review",
		arguments: {
			file: argument(s.string(), { description: "The .pkg `package --pkg` wrote" }),
		},
		flags: {
			apiKey: flag.string("api-key", {
				valueName: "id",
				description:
					"An App Store Connect API key id, with --api-issuer; altool reads AuthKey_<id>.p8 from ~/.appstoreconnect/private_keys",
			}),
			apiIssuer: flag.string("api-issuer", {
				valueName: "id",
				description: "The issuer id of the API key's team",
			}),
			appleId: flag.string("apple-id", {
				valueName: "email",
				description: "The Apple ID to upload as, with --password-env or --keychain-item",
			}),
			passwordEnv: flag.string("password-env", {
				valueName: "name",
				description: "The environment variable holding the Apple ID's app-specific password",
			}),
			keychainItem: flag.string("keychain-item", {
				valueName: "name",
				description: "The keychain item holding the Apple ID's app-specific password",
			}),
			json: flag.boolean("json", {
				description: "Print the result as JSON: { file, uploaded }",
			}),
		},
		examples: [
			"upload release/Notes-1.0.0.pkg --api-key ABC123DEF4 --api-issuer 69a6de7e-…",
			"upload release/Notes-1.0.0.pkg --apple-id me@example.com --password-env ASC_PASSWORD",
		],
	}),
});
