/**
 * English translation catalog for the auth app. Holds all user-facing UI strings —
 * layout metadata, transactional email copy, OAuth scope descriptions, the
 * authorize and logout flows, account/admin navigation, and the profile, sessions,
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	layout: {
		meta: {
			title: "Auth by Sergio Xalambrí",
			description: "Simple & reliable authentication for developers",
		},
	},

	/**
	 * `footer` sits outside the per-message sections because the shared email
	 * layout appends it to every message.
	 */
	emails: {
		footer:
			"This is an automated message about your Auth account. Nobody reads replies to the sender address.",

		newSignIn: {
			subject: "New sign-in to your account",
			preview: "Your account was signed in to from a new session.",
			heading: "New sign-in to your account",
			body: "Somebody signed in to your Auth account. Here is what we recorded about it.",
			facts: {
				browser: "Browser",
				device: "Device",
				ip: "IP address",
				ipUnknown: "Not recorded",
			},
			devices: {
				desktop: "Desktop",
				mobile: "Phone",
				tablet: "Tablet",
				unknown: "Unknown device",
			},
			expected: "If this was you, there is nothing to do.",
			action: "Review your devices",
			unexpected:
				"If it was not you, review your devices, sign the session out, and change your password.",
		},

		passkeyAdded: {
			subject: "A passkey was added to your account",
			preview: "A new passkey can now sign in to your Auth account.",
			heading: "A passkey was added to your account",
			body: "The passkey {$name} can now sign in to your Auth account.",
			expected: "If you added it, there is nothing to do.",
			action: "Review your passkeys",
			unexpected:
				"If you did not add it, remove it from your passkeys and sign your other sessions out.",
		},

		passkeyRemoved: {
			subject: "A passkey was removed from your account",
			body: "The passkey {$name} no longer signs in to your Auth account.",
			expected: "If you removed it, there is nothing to do.",
			action: "Review your passkeys",
			unexpected: "If this was not you, change your password and sign your other sessions out.",
		},

		passwordAdded: {
			subject: "A password was added to your account",
			body: "Your Auth account can now be signed in to with a password.",
			expected: "If you added it, there is nothing to do.",
			action: "Choose another password",
			unexpected:
				"If this was not you, choose another password now. That also signs out everything that is signed in to your account.",
		},

		passwordCode: {
			subject: "{$code} is your code to add a password",
			preview: "Type this code in the browser where you asked for it.",
			heading: "Add a password",
			body: "Type this code in the browser where you asked for it. Never read it out to anyone: we will not ask you for it.",
			expiry: "The code works for {$minutes} minutes and can be used once.",
			ignore:
				"If you did not ask for this, someone else may be signed in to your account. Do not share the code, and review where you are signed in.",
		},

		connectionAdded: {
			subject: "{$provider} is connected to your account",
			body: "You can sign in to your Auth account with {$provider} from now on.",
			expected: "If you just connected it or signed in with it, there is nothing to do.",
			action: "Review connected accounts",
			unexpected: "If this was not you, disconnect it, then sign out every other device.",
		},

		connectionRemoved: {
			subject: "{$provider} is no longer connected to your account",
			body: "It no longer signs in to your Auth account.",
			action: "Review connected accounts",
			owner: {
				expected: "If you disconnected it, there is nothing to do.",
				unexpected:
					"If this was not you, someone may be signed in to your account. Sign out every other device.",
			},
			admin: {
				expected:
					"We disconnected it for you. You can still sign in with a code sent to this address.",
				unexpected: "If you did not ask for it, you can connect it again from your account.",
			},
		},

		connectCode: {
			subject: "{$code} is your code to continue signing in",
			preview: "Type this code in the browser where you asked for it.",
			heading: "Confirm your email",
			body: "Someone signed in with another service, such as GitHub, using this address. If it was you, type this code in the browser where you did. Never read it out to anyone: we will not ask you for it.",
			expiry: "The code works for {$minutes} minutes and can be used once.",
			ignore: "If it was not you, ignore this message. Nothing is connected without the code.",
		},

		changeEmailCode: {
			subject: "{$code} is your code to confirm this address",
			preview: "Type this code in the browser where you asked for it.",
			heading: "Confirm your new email",
			body: "Someone is moving their Auth account to this address. If it is you, type this code in the browser where you asked for it. Never read it out to anyone: we will not ask you for it.",
			expiry: "The code works for {$minutes} minutes and can be used once.",
			ignore: "If it is not you, ignore this message. Nothing changes without the code.",
		},

		backupEmailCode: {
			subject: "{$code} is your code to add this backup email",
			preview: "Type this code in the browser where you asked for it.",
			heading: "Confirm your backup email",
			body: "Someone is adding this address to their Auth account, to get back in if they lose their main one. If it is you, type this code in the browser where you asked for it. Never read it out to anyone: we will not ask you for it.",
			expiry: "The code works for {$minutes} minutes and can be used once.",
			ignore: "If it is not you, ignore this message. Nothing changes without the code.",
		},

		backupEmailChanged: {
			added: "Your backup email was added",
			removed: "Your backup email was removed",
			addedBody: "{$address} can now get you back into your Auth account if you lose this address.",
			removedBody: "Your Auth account no longer has a backup email.",
			unexpected: "If this was not you, change it and sign out every session you do not know.",
			action: "Open backup email",
			expected: "If this was you, there is nothing to do.",
		},

		recoveryCode: {
			subject: "{$code} is your code to get back in",
			preview: "Type this code in the browser where you asked for it.",
			heading: "Get back into your account",
			body: "Someone is using this backup email to get into an Auth account. If it is you, type this code in the browser where you asked for it. Never read it out to anyone: we will not ask you for it.",
			expiry: "The code works for {$minutes} minutes and can be used once.",
			ignore: "If it is not you, ignore this message. Nothing changes without the code.",
		},

		recoveryRequested: {
			subject: "Someone is getting into your account with its backup email",
			reminderSubject: "Reminder: someone is getting into your account",
			preview: "They can finish from {$date} unless you stop it.",
			heading: "Is it you getting back in?",
			body: "Someone who reads your backup email said they can no longer read this one. From {$date} they can make the backup email your main address.",
			unexpected: "If this was not you, stop it now. It takes one click and no sign-in.",
			action: "Stop it",
			expected: "If this was you, come back after that date with your backup email.",
		},

		emailChanged: {
			subject: "Your Auth account uses another email now",
			preview: "If it was not you, you can undo it until {$date}.",
			heading: "Your email address was changed",
			body: "Your Auth account no longer uses this address. You sign in with the new one from now on.",
			unexpected:
				"If it was not you, get your account back. It works until {$date}, and takes one click and no sign-in.",
			action: "It wasn’t me, undo it",
			expected: "If it was you, there is nothing to do.",
		},

		deletionRequested: {
			subject: "Your Auth account will be deleted",
			preview: "Sign in before {$date} to keep it.",
			heading: "Your account will be deleted",
			body: "You asked us to delete your Auth account, and you were signed out everywhere. We delete it after {$date}.",
			keep: "If you change your mind, or it was not you, sign in before then and choose to keep it.",
			action: "Keep my account",
			expected: "If you still want to delete it, there is nothing else to do.",
		},

		accountDeleted: {
			subject: "Your Auth account was deleted",
			preview: "It cannot be brought back.",
			heading: "Your account was deleted",
			body: "We deleted your Auth account and what we had about you. It cannot be brought back.",
			again: "You can create a new account with this address whenever you want.",
		},

		twoStepChanged: {
			on: {
				subject: "Two-step sign-in is on",
				body: "Apps that require two-step sign-in will now ask for a code from your authenticator app.",
			},
			off: {
				subject: "Two-step sign-in was turned off",
				body: "Your authenticator app and your recovery codes no longer work for your Auth account.",
			},
			reset: {
				subject: "Two-step sign-in was reset",
				body: "Your old authenticator app and recovery codes no longer work. The next app that requires two-step sign-in will ask you to set it up again.",
			},
			recoveryCodeUsed: {
				subject: "A recovery code was used to sign in",
				body: "Someone signed in to your Auth account with one of your recovery codes. Each code works once, so that one is gone.",
			},
			recoveryCodesReplaced: {
				subject: "Your recovery codes were replaced",
				body: "New recovery codes were made for your Auth account, and the earlier ones no longer work.",
			},
			expected: "If you did this, there is nothing to do.",
			action: "Review two-step sign-in",
			unexpected:
				"If this was not you, change your password, remove passkeys you do not recognize and sign your other sessions out.",
		},

		twoStepResetCode: {
			subject: "{$code} is your code to reset two-step sign-in",
			preview: "Type this code only if you lost your authenticator app.",
			heading: "Reset two-step sign-in",
			body: "Type this code in the browser where you asked for it. Never read it out to anyone: we will not ask you for it.",
			expiry: "The code works for {$minutes} minutes and can be used once.",
			ignore:
				"If you did not ask for this, someone else may be signing in as you. Do not share the code, and change your password if you have one.",
		},

		twoStepResetRequested: {
			subject: "Someone asked to reset your two-step sign-in",
			reminderSubject: "Reminder: your two-step sign-in is about to be reset",
			preview: "It can be reset from {$date} unless you stop it.",
			heading: "Your two-step sign-in can be reset soon",
			body: "Someone who can read your email asked to remove the authenticator app from your Auth account. They can finish from {$date}.",
			unexpected: "If this was not you, stop it now. It takes one click and no sign-in.",
			action: "Stop the reset",
			expected: "If this was you, sign in again after that date and ask for the reset once more.",
		},

		supportRequested: {
			subject: "Can we open {$app} as you?",
			preview: "{$admin} asked, and only you can allow it.",
			heading: "Can we open {$app} as you?",
			body: "{$admin} wants to open {$app} with your account to help you.",
			reason: "Their reason: “{$reason}”",
			permissions: "They would be able to:",
			limit: "Only this, for up to one hour at a time during one day.",
			action: "Answer the request",
			ignore: "Nothing happens unless you allow it. The request closes on {$date}.",
		},

		supportAnswered: {
			allowed: {
				subject: "{$person} allowed you to open {$app}",
				heading: "{$person} said yes",
				body: "You can open {$app} as {$person} until {$date}. Each visit lasts one hour.",
			},
			declined: {
				subject: "{$person} declined your request for {$app}",
				heading: "{$person} said no",
				body: "You cannot open {$app} as {$person}.",
			},
			action: "See the request",
		},

		agentConnected: {
			subject: "{$agent} can now use {$app} as you",
			heading: "{$agent} can now use {$app} as you",
			body: "You connected {$agent}, an AI tool from {$host}, to {$app}.",
			permissions: "It can:",
			warning: "If this was not you, disconnect it and change your password.",
			action: "See your connected tools",
		},
		supportStarted: {
			subject: "{$admin} opened {$app} as you",
			preview: "It ends by itself on {$date}.",
			heading: "{$admin} opened {$app} as you",
			body: "You allowed this. It ends by itself on {$date}, and you can end it sooner.",
			permissions: "They can:",
			action: "End it now",
		},

		signInCode: {
			subject: "{$code} is your Auth sign-in code",
			preview: "Type this code in the browser where you asked for it.",
			heading: "Your sign-in code",
			body: "Type this code in the browser where you asked for it to sign in. It works only there.",
			expiry: "The code works for {$minutes} minutes and can be used once.",
			ignore: "If you did not try to sign in, you can ignore this message.",
		},

		verifyEmail: {
			subject: "Confirm your email address",
			preview: "Confirm your email address to finish setting up your Auth account.",
			heading: "Confirm your email address",
			body: "Confirm that this address belongs to you, so the apps you sign in to are told your email is yours.",
			action: "Confirm email address",
			/**
			 * Reads the number from the single constant that also sets the resend
			 * window, so the promised lifetime always matches the token's actual one.
			 */
			expiry:
				"This link works for {$minutes} minutes and can be used once. If it has expired, ask for a new one from your profile.",
			ignore:
				"If you did not create an Auth account and did not sign in, you can ignore this message.",
		},

		resetPassword: {
			subject: "Reset your password",
			preview: "Use this link to choose a new password for your Auth account.",
			heading: "Reset your password",
			body: "Somebody asked to reset the password on your Auth account. Choose a new one here.",
			action: "Choose a new password",
			/**
			 * Reads the number from the constant that sets the token's own lifetime,
			 * so the promised window always matches the link's actual one.
			 */
			expiry: "This link works for {$minutes} minutes and can be used once.",
			unexpected:
				"If you did not ask for this, you can ignore this message. Your password stays as it is until this link is used.",
		},

		passwordChanged: {
			subject: "Your password was changed",
			preview: "The password on your Auth account was changed.",
			heading: "Your password was changed",
			body: "The password on your Auth account has just been changed.",
			sessions:
				"Your other devices and apps have been signed out, so you will be asked to sign in again there.",
			action: "Sign in",
			unexpected:
				"If this was not you, reply to this message straight away — somebody else may have access to this mailbox.",
		},
	},

	/**
	 * Every outcome of the request form reads the same, keeping whether an
	 * address is registered private.
	 */
	password: {
		forgot: {
			documentTitle: "Reset your password",
			title: "Reset your password",
			description: "We will email you a link to choose a new password.",
			/**
			 * Phrased as the reader's problem, the sentence they are scanning the
			 * sign-in card for.
			 */
			link: "Forgot your password?",
			email: { label: "Email address", placeholder: "you@example.com" },
			submit: "Send reset link",
			back: "Back to sign in",
			errors: {
				invalid: "Enter a valid email address.",
			},
		},

		sent: {
			documentTitle: "Check your inbox",
			title: "Check your inbox",
			description:
				"If that address belongs to an account, a link to choose a new password is on its way. It works for 30 minutes.",
			otherAddress: "Use a different email",
		},

		reset: {
			documentTitle: "Choose a new password",
			title: "Choose a new password",
			description: "Enter the password you want to use from now on.",
			password: { label: "New password" },
			confirmation: { label: "Repeat new password" },
			submit: "Change password",
			errors: {
				invalid: "Enter a new password and repeat it.",
				mismatch: "The two passwords do not match.",
				failedTitle: "Something went wrong",
				failed: "Your password was not changed. Ask for a new link and try again.",
			},
		},

		invalid: {
			documentTitle: "This link no longer works",
			title: "This link no longer works",
			description:
				"Reset links expire and can only be used once. Ask for a new one to choose a password.",
			action: "Ask for a new link",
		},

		/**
		 * One sentence per rule a new password can break, shown above the registration
		 * and new-password forms alike, each naming what to change.
		 */
		policy: {
			tooShort: "Use at least {$minLength} characters.",
			tooLong: "Use at most {$maxLength} characters.",
			common: "That password is too common. Choose one that is harder to guess.",
			breached:
				"That password has appeared in a data breach, so attackers try it first. Choose a different one.",
			similarToIdentifier: "Your password can't contain your email address or username.",
			other: "Choose a different password.",
		},

		done: {
			documentTitle: "Password changed",
			title: "Password changed",
			description:
				"Your new password is ready, and everything that was signed in to your account has been signed out.",
			action: "Sign in",
		},
	},

	scopes: {
		openid: "Verify your identity",
		profile: "Access your basic profile information",
		email: "Access your email address",
		offline_access: "Keep you signed in when you're not actively using the app",
	},

	/** Links to the legal documents, whose own text is in `resources/content/legal`. */
	legal: {
		privacy: "Privacy policy",
		terms: "Terms of service",
	},

	authorize: {
		header: {
			title: "Continue to {$client}",
			returnsTo: "You will go back to {$host} once you are signed in.",
			codeTitle: "Check your email",
			codeDescription: "Type the 6-digit code we sent to {$address}.",
			passwordTitle: "Enter your password",
		},

		/** A link that cannot start a sign-in, read by whoever followed it and by the app's developer. */
		brokenLink: {
			title: "This sign-in link does not work",
			client:
				"It comes from an app we don't know. Go back to the app and try again. If it keeps happening, tell the people who run it.",
			redirect:
				"{$client} has a problem with its sign-in. Go back and try again. If it keeps happening, tell the people who run it.",
		},

		/** A sign-in step that cannot go on, with a button that starts again. */
		problem: {
			expired: {
				title: "This sign-in has expired",
				description:
					"It took too long, or you finished it in another tab. Go back to the app you were signing in to and start again.",
				action: "Go to your account",
			},
			failed: {
				title: "We could not finish signing you in",
				description: "Nothing is wrong with your account. Please try again.",
				action: "Try again",
			},
		},

		/**
		 * One line per OAuth error code a refused sign-in can carry, since the
		 * sign-in page shows the reason as a single sentence above the form.
		 */
		errors: {
			accessDenied: "That password is not right. Try again, or get a code by email.",
			serverError: "Something went wrong. Please try again.",
			emailInvalid: "Enter a valid email address.",
			addressHeld:
				"An account stopped using this address in the last 7 days. Sign in with its new address, or undo the change from the email we sent here.",
			codeFormat: "Enter the 6-digit code from the email.",
			codeInvalid: "That code is not right. You can try {$attempts} more times.",
			codeExhausted: "Too many wrong codes. Ask for a new code.",
			codeExpired: "That code has expired. Ask for a new code.",
			codeMissing: "There is no code waiting for this browser. Ask for a new code.",
			passkeyRefused:
				"That passkey could not sign you in. Try again, or use a code sent to your email.",
		},

		forms: {
			separator: "or",
			next: "Continue",
			/** On the button this browser signed in with last time. */
			lastUsed: "Last used",
			changeEmail: "Use a different email",
			agreement:
				"By continuing, you agree to the {#terms}terms{/terms} and {#privacy}privacy policy{/privacy}.",

			/** The address everyone starts with, and the code mailed to one with no password. */
			emailCode: {
				email: { label: "Email address", placeholder: "you@example.com" },
				code: { label: "Sign-in code" },
				resend: "Send a new code",
			},

			password: { label: "Password", emailCode: "Email me a code instead" },

			passkey: {
				cta: "Use a passkey",
				failed: "The passkey prompt closed without signing you in. Try again.",
			},

			github: {
				cta: "Continue with GitHub",
			},
		},

		formPost: {
			title: "Returning to the app",
			submit: "Continue",
			noscript: "JavaScript is off in this browser. Press Continue to finish.",
		},
	},

	sessions: {
		title: "Sessions",
		description:
			"The devices and browsers signed in to your account. Sign out any you do not recognize.",
		current: "This device",
		others: "Keep this device signed in and end the rest.",
		alone: "This is the only place you are signed in.",
		stale: "Inactive",
		/** `{$when}` is a distance from now, such as "3 days ago" or "yesterday". */
		active: "Active {$when}",
		expires: "Expires on {$date}",
		actions: {
			revoke: "Sign out",
			revokeAll: "Sign out all others",
		},
		confirm: {
			cancel: "Cancel",
			revoke: {
				title: "Sign out this device?",
				description: "{$device} has to sign in again to use your account.",
				descriptionCurrent: "This is the device you are using now, so it signs you out.",
				confirm: "Sign out",
			},
			revokeAll: {
				title: "Sign out every other device?",
				description: "Each one has to sign in again. This device stays signed in.",
				confirm: "Sign out all others",
			},
		},
		empty: "No active sessions found.",
		/** `{$browser}` and `{$os}` are product names, the same in every language. */
		name: "{$browser} on {$os}",
		device: {
			desktop: "Desktop",
			mobile: "Mobile",
			tablet: "Tablet",
			unknown: "Unknown device",
		},
	},

	logout: {
		documentTitle: "Logout",
		title: "Log out of your account?",
		description: "This ends your session in this browser and tells the apps you signed in to.",
		cta: "Logout",
		cancel: "Cancel",
		/** Shown while the apps are being told, just before the browser moves on. */
		progress: {
			title: "Logging you out",
			description: "The apps you signed in to are being told. You will move on in a moment.",
		},
		continue: "Click here to continue",
	},

	/**
	 * Every outcome a token can have gets its own heading and sentence, so
	 * nobody is left guessing whether their address is confirmed.
	 */
	verifyEmail: {
		documentTitle: "Email verification",
		/**
		 * Asks the reader to press the button, since pressing it is the actual
		 * confirmation — opening the link only brings them here.
		 */
		confirm: {
			title: "Confirm your email address",
			description:
				"Press the button to confirm that this address belongs to you. The link can only be used once.",
			submit: "Confirm email address",
		},
		verified: {
			title: "Email address confirmed",
			description: "Thank you. This address is confirmed, and nothing else is needed here.",
			action: "Go to your account",
		},
		/**
		 * One message covers expired, already used, and malformed link states,
		 * keeping which one applies private from whoever is holding the link.
		 */
		invalid: {
			title: "This link no longer works",
			description:
				"Verification links last a few minutes and can only be used once. Sign in and ask for a new one from your profile.",
			action: "Sign in",
		},
		unavailable: {
			title: "Something went wrong",
			description: "We could not check that link just now. Please try again in a moment.",
		},
	},

	/** Too many attempts in a short time, on any page or form. */
	limited: {
		title: "Too many attempts",
		description: "Wait a minute, then go back and try again.",
	},

	splat: {
		notFound: {
			title: "Not Found",
			description: "The page you are looking for does not exist.",
			action: "Go to your account",
		},
	},

	admin: {
		nav: {
			/** Names the admin area under the product's name, and first in its trails. */
			area: "Admin",
			label: "Admin navigation",
			items: {
				dashboard: "Dashboard",
				clients: "Clients",
				subjects: "Users",
				audit: "Audit log",
				account: "Account",
			},
		},
		breadcrumbs: {
			label: "Breadcrumb",
		},
		pagination: {
			label: "Pagination",
			previous: "Previous",
			next: "Next",
			/** Between the two links on a phone, where the page numbers have no room. */
			status: "Page {$page} of {$pages}",
		},
		cancel: "Cancel",
		/** Heading over what cannot be undone. */
		danger: "Danger zone",
		dashboard: {
			documentTitle: "Admin Dashboard | Auth",
			title: "Dashboard",
			description: "Who uses this server, how they sign in, and what may need you.",
			attention: {
				title: "Needs attention",
				empty: "Nothing needs you right now.",
				viewUser: "View user",
				viewClient: "View client",
				reset: {
					title: "{$person} asked to reset two-step sign-in",
					detail:
						"It opens {$date}. They were emailed, and can stop it until then if it was not them.",
				},
				passkey: {
					title: "{$person} has a passkey that stopped working: {$passkey}",
					detail: "It was turned off because it may have been copied. Ask them to add a new one.",
				},
				locked: {
					title: "{$person} typed too many wrong two-step codes",
					detail: "They can try again {$date}.",
				},
				secret: {
					title: "{$client} has a secret it no longer uses: {$secret}",
					detail: "Nothing used it for {$days} days, and another one is in use. You can revoke it.",
				},
			},
			charts: {
				people: { title: "New users", description: "In the last {$days} days" },
				signIns: {
					title: "Sign-ins",
					description: "In the last {$days} days",
					since: "Since counting began, {$day}",
				},
				refused: {
					title: "Refused sign-ins",
					description: "In the last {$days} days",
					since: "Since counting began, {$day}",
				},
				day: "{$day}: {$total}",
				unknown: "{$day}: not counted yet",
				today: "Today",
				peak: "Busiest day: {$total}",
			},
			methods: {
				title: "How people sign in",
				description: "In the last {$days} days",
				since: "Since counting began, {$day}",
				empty: "Nobody signed in since this started being counted.",
				columns: { method: "Method", accepted: "Sign-ins", refused: "Refused" },
				names: {
					email: "Code by email",
					pwd: "Password",
					pop: "Passkey",
					fed: "GitHub",
					otp: "Two-step code",
				},
			},
			apps: {
				title: "Apps by people",
				description: "How many people have opened each app",
				empty: "Nobody has opened an app yet.",
				people:
					".input {$count :number}\n.match $count\none {{{$count} person}}\n* {{{$count} people}}",
			},
			people: { title: "Newest users", all: "All users" },
			stats: {
				clients: {
					label: "Clients",
					description: "Apps people can sign in to",
				},
				subjects: {
					label: "Users",
					description: "People with an account",
				},
				sessions: {
					label: "Active sessions",
					description: "Devices and browsers signed in now",
				},
			},
		},
		audit: {
			documentTitle: "Audit log | Auth",
			title: "Audit log",
			description: "What people, admins and this server did in the last 90 days.",
			/** One person's or one app's log. */
			about: {
				documentTitle: "Audit log: {$name} | Auth",
				subject: "What {$name} did, and what was done to their account, in the last 90 days.",
				deletedSubject:
					"What is left of the deleted account {$number}. Its name, addresses and devices are gone.",
				client: "What happened in {$name} and to its registration in the last 90 days.",
				deletedClient: "What happened in {$name}, which was deleted, in the last 90 days.",
			},
			filters: {
				label: "Filter the audit log",
				person: { label: "Person", placeholder: "Name, username, email or number" },
				app: "App",
				apply: "Apply",
				is: "is",
				isAnyOf: "is any of",
				remove: "Remove filter",
				clear: "Clear filters",
				found:
					".input {$count :number}\n.match $count\none {{{$count} entry}}\n* {{{$count} entries}}",
			},
			empty: {
				title: "Nothing recorded yet",
				description: "Every sign-in and every change shows here once it happens.",
			},
			noMatches: {
				title: "Nothing matches these filters",
				description: "Try another person or app. Entries are kept for 90 days.",
			},
			/** Under the list, which loads more by itself as it is scrolled. */
			older: "Show older entries",
			end: "That is everything from the last 90 days.",
			/** Leads back up from a page that starts further down. */
			latest: "Show the newest entries",
			/** Badge on something that was tried and did not work. */
			refused: "Refused",
			/** Several things done in one visit, before it is opened. */
			visit: {
				summary:
					".input {$start :string}\n.input {$count :number}\n.match $start $count\nsignIn one {{{#actor/} signed in to {#client/} and did {$count} more thing}}\nsignIn * {{{#actor/} signed in to {#client/} and did {$count} more things}}\nrefused * {{{#actor/} was refused {$count} times}}\n* * {{{#actor/} did {$count} things}}",
				refused: "{$count :number} refused",
				/** Above the last entries of a long one, leading to the page with every one. */
				all: "See all {$count :number}",
				documentTitle: "Visit | Audit log | Auth",
				title: "Visit",
				description:
					"What was done in one browser, until somebody signed out or 30 minutes went by without a request.",
				later: "Show later entries",
				/** Says what the mark on an entry means to somebody who cannot see it. */
				matched: "Matches",
			},
			/** Under an edit, naming what it changed. */
			changed: "Changed: {$fields}",
			device: "{$browser} on {$os}",
			/** Whoever did something and has no account to name. They start a sentence. */
			actors: { command: "A command", system: "This server", stranger: "Someone" },
			/** What stands where a name would be, before the account's number or the app's name. */
			deleted: { account: "Deleted account", app: "Deleted app", mention: "[deleted]" },
			fields: {
				name: "name",
				username: "username",
				language: "language",
				timeZone: "time zone",
				picture: "picture",
				emailVerified: "email verification",
				description: "description",
				logo: "logo",
				website: "website",
				redirectUris: "redirect addresses",
				logoutUris: "sign-out addresses",
				twoStep: "two-step requirement",
				signInMaxAge: "sign-in age limit",
				securityEventsUri: "security events address",
				backchannelLogout: "back-channel sign-out",
				frontchannelLogout: "front-channel sign-out",
				supportUri: "support address",
				resourceUri: "AI tools address",
			},
			/** One per recorded action, by its name. */
			sentences: {
				sign_in: {
					completed: "{#actor/} signed in to {#client/}",
					refused:
						".input {$account :string}\n.input {$method :string}\n.match $account $method\nself pwd {{{#actor/} tried to sign in to {#client/} with a wrong password}}\nself email {{{#actor/} tried to sign in to {#client/} with a wrong emailed code}}\nself otp {{{#actor/} tried to sign in to {#client/} with a wrong two-step code}}\nknown pwd {{{#actor/} tried to sign in to {#client/} as {#subject/} with a wrong password}}\nknown email {{{#actor/} tried to sign in to {#client/} as {#subject/} with a wrong emailed code}}\nknown otp {{{#actor/} tried to sign in to {#client/} as {#subject/} with a wrong two-step code}}\n* pwd {{{#actor/} tried to sign in to {#client/} with an email address that has no account}}\n* email {{{#actor/} tried to sign in to {#client/} with a wrong emailed code}}\n* pop {{{#actor/} tried to sign in to {#client/} with a passkey that was refused}}\n* * {{{#actor/} tried to sign in to {#client/} and was refused}}",
				},
				sign_out: {
					completed: "{#actor/} signed out",
				},
				session: {
					ended:
						".input {$by :string}\n.input {$app :string}\n.match $by $app\nself known {{{#actor/} ended one of their sessions in {#client/}}}\nself * {{{#actor/} ended one of their sessions}}\n* * {{{#actor/} ended a session of {#subject/}}}",
				},
				sessions: {
					ended:
						".input {$by :string}\n.match $by\nself {{{#actor/} signed out of their other devices}}\n* {{{#actor/} ended every session of {#subject/}}}",
				},
				code: {
					refused:
						".input {$by :string}\n.input {$account :string}\n.match $by $account\nself * {{{#actor/} typed a wrong code}}\n* known {{{#actor/} typed a wrong code for {#subject/}}}\n* * {{{#actor/} typed a wrong code}}",
				},
				app: {
					opened: "{#actor/} opened {#client/}",
					allowed: "{#actor/} allowed {#client/} to use their account",
					disconnected: "{#actor/} disconnected {#client/}",
				},
				account: {
					created: "{#actor/} created their account",
					data_downloaded: "{#actor/} downloaded their data",
					deletion_requested: "{#actor/} asked to delete their account",
					kept: "{#actor/} kept their account",
					deleted: "{#actor/} deleted the account of {#subject/}",
				},
				profile: {
					updated:
						".input {$by :string}\n.match $by\nself {{{#actor/} edited their profile}}\n* {{{#actor/} edited the profile of {#subject/}}}",
				},
				role: {
					changed:
						".input {$role :string}\n.match $role\nadmin {{{#actor/} made {#subject/} an admin}}\n* {{{#actor/} removed {#subject/} from the admins}}",
				},
				picture: {
					refused: "{#actor/} refused a picture that {#subject/} uploaded",
				},
				email: {
					verified: "{#actor/} confirmed their email address",
					changed: "{#actor/} changed their email address",
					change_undone: "{#actor/} undid the change of their email address",
				},
				backup_email: {
					added: "{#actor/} added a backup email address",
					removed: "{#actor/} removed their backup email address",
				},
				recovery: {
					requested: "{#actor/} asked to recover their account with the backup address",
					completed: "{#actor/} recovered their account with the backup address",
					stopped: "{#actor/} stopped the recovery of their account",
				},
				password: {
					added: "{#actor/} added a password",
					changed: "{#actor/} changed their password",
					refused: "{#actor/} typed a wrong current password",
					reset_requested: "{#actor/} asked to reset the password of {#subject/}",
					reset: "{#actor/} reset their password",
				},
				passkey: {
					added: "{#actor/} added a passkey",
					renamed: "{#actor/} renamed a passkey",
					removed: "{#actor/} removed a passkey",
					suspended: "{#actor/} turned off a passkey of {#subject/} that may have been copied",
				},
				provider: {
					connected: "{#actor/} connected {$provider}",
					disconnected:
						".input {$by :string}\n.match $by\nself {{{#actor/} disconnected {$provider}}}\n* {{{#actor/} disconnected {$provider} from {#subject/}}}",
				},
				two_step: {
					enabled: "{#actor/} turned on two-step sign-in",
					disabled: "{#actor/} turned off two-step sign-in",
					codes_replaced: "{#actor/} replaced their recovery codes",
					recovery_code_used: "{#actor/} used a recovery code",
					reset_requested: "{#actor/} asked to reset two-step sign-in",
					reset_cancelled: "{#actor/} cancelled the reset of two-step sign-in",
					reset: "{#actor/} reset two-step sign-in",
				},
				ai_tool: {
					allowed: "{#actor/} allowed {$tool} to use {#client/}",
					denied: "{#actor/} did not allow {$tool} to use {#client/}",
					disconnected: "{#actor/} disconnected {$tool} from {#client/}",
					left: "{$tool} disconnected itself from {#client/} for {#subject/}",
					stopped:
						"{#actor/} disconnected {$tool} from {#client/} for {#subject/}, because its access may have been copied",
				},
				support: {
					requested: "{#actor/} asked {#subject/} to let them open {#client/}",
					allowed: "{#actor/} allowed support to open {#client/}",
					declined: "{#actor/} did not allow support to open {#client/}",
					ended:
						".input {$by :string}\n.match $by\nself {{{#actor/} ended the access support had to {#client/}}}\n* {{{#actor/} ended their access to {#client/} as {#subject/}}}",
					visited: "{#actor/} opened {#client/} as {#subject/}",
				},
				client: {
					created: "{#actor/} added the app {#client/}",
					updated: "{#actor/} edited the app {#client/}",
					deleted: "{#actor/} deleted the app {#client/}",
					secret_created: "{#actor/} created the secret “{$name}” for {#client/}",
					secret_revoked: "{#actor/} revoked the secret “{$name}” of {#client/}",
					scope_created: "{#actor/} added the permission “{$scope}” to {#client/}",
					scope_removed: "{#actor/} removed the permission “{$scope}” from {#client/}",
				},
			},
		},
		clients: {
			documentTitle: "Clients | Auth",
			title: "Clients",
			description: "The apps that let people sign in with this server.",
			/** Badge on this server's own registration, which it manages itself. */
			readOnly: "Read-only",
			secretWarning: "Copy the secret now and keep it somewhere safe. It is only shown this once.",
			empty: {
				title: "No clients yet",
				description: "Register an app to let people sign in to it with this server.",
			},
			sections: {
				registration: "Registration",
				app: "App",
				addresses: "Addresses",
				signIn: "Sign-in",
				notifications: "Account events",
				support: "Support access",
				agents: "AI tools",
			},
			table: {
				name: "Client",
				createdAt: "Created",
				actions: "Actions",
			},
			actions: {
				create: "New client",
				view: "View client",
				edit: "Edit",
				delete: "Delete",
				more: "More actions",
				copy: "Copy",
				copied: "Copied",
			},
			signInMaxAge:
				".input {$count :number}\n.match $count\none {{After {$count} day}}\n* {{After {$count} days}}",
			detail: {
				id: "Client ID",
				secret: "Client secret",
				secondFactor: {
					label: "Two-step sign-in",
					required: "Required",
					optional: "Only when the app asks for it",
				},
				sessionRequired: "Sends the session ID",
				defaultAddress: "Default",
				notSet: "Not set",
				authorizedUsers: "Authorized users",
			},
			/** What an app lets someone else do for a person, on its page in Admin. */
			scopes: {
				title: "Permissions",
				description:
					"What an AI tool, or an admin giving support, can do in this app as someone. Signing in to the app never asks about these.",
				empty: "None listed, so people are asked about two: seeing everything, and making changes.",
				makesChanges: "Makes changes",
				create: {
					action: "New permission",
					title: "New permission",
					name: {
						label: "Scope",
						placeholder: "monitors:write",
						help: "What the app reads in the token.",
					},
					label: {
						label: "What it allows",
						placeholder: "Add, edit and delete your monitors",
						help: "People read this when they are asked.",
					},
					description: {
						label: "More detail (optional)",
						placeholder: "Deleting a monitor also deletes its history.",
						help: "Shown under it.",
					},
					makesChanges: "It makes changes, so people have to tick it",
					submit: "Add permission",
				},
				errors: {
					name: "Use letters, numbers and : . / _ - with no spaces.",
					taken: "This app already has that scope.",
					label: "Enter what it allows, in 120 characters or fewer.",
				},
				remove: {
					action: "Remove",
					title: 'Remove "{$name}"?',
					description:
						"Whatever people gave it to loses it within 15 minutes. An AI tool left with no permissions has to be connected again.",
					confirm: "Remove",
				},
			},
			secrets: {
				title: "Secrets",
				description:
					"Use one for each place the app runs. To change one, add a new secret, give it to the app, then revoke the old one. An app always keeps at least one.",
				endsIn: "Ends in {#code}{$ending}{/code}",
				createdOn: "Created on {$date}",
				lastUsedOn: "Last used on {$date}",
				neverUsed: "Never used",
				created: "Secret created",
				create: {
					action: "New secret",
					title: "New secret",
					name: "Name",
					placeholder: "Production",
					help: "Where the app will use it.",
					submit: "Create secret",
					error: "Enter a name of 64 characters or fewer.",
				},
				revoke: {
					action: "Revoke",
					title: "Revoke {$name}?",
					description:
						"Anything still using this secret stops working right away. This cannot be undone.",
					confirm: "Revoke secret",
				},
			},
			create: {
				documentTitle: "New client | Auth",
				title: "New client",
				description: "Register an app, then give it the client ID and secret you get back.",
				success: "Client created",
			},
			edit: {
				documentTitle: "Edit {$name} | Auth",
				title: "Edit client",
			},
			delete: {
				action: "Delete client",
				title: "Delete {$name}?",
				description:
					"People can no longer sign in to this app, and the access they gave it is removed. This cannot be undone.",
			},
			form: {
				name: {
					label: "Name",
					placeholder: "My app",
					help: "People see it when they sign in, and in their list of apps.",
				},
				description: {
					label: "Description",
					placeholder: "What the app is for, in 280 characters or fewer",
					help: "Shown under the app's name in the same places.",
				},
				websiteUrl: {
					label: "Website",
					placeholder: "https://example.com",
					help: "The app's name links here in people's list of apps.",
				},
				logo: {
					label: "Logo",
					hint: "Shown with the app's name. Use a PNG, JPEG or WebP of up to 5 MB.",
					add: "Add a logo",
					change: "Change logo",
					remove: "Remove logo",
					keep: "Keep logo",
					errors: {
						type: "Choose a PNG, JPEG or WebP image.",
						size: "That logo is too large. Choose one of up to 5 MB and 6 megapixels.",
						damaged: "That logo could not be read. Choose another one.",
						matched: "That logo cannot be used. Choose another one.",
						unchecked: "We could not check that logo. Choose it again in a moment.",
						again: "Choose the logo again. It was not saved.",
					},
				},
				logoUrl: {
					label: "Logo URL",
					placeholder: "https://example.com/logo.png",
					help: "Only for a logo hosted somewhere else. A logo added above replaces it.",
				},
				redirectUri: {
					label: "Redirect URIs",
					item: "Redirect URI",
					placeholder: "https://example.com/callback",
					help: "Where people return after signing in. Add one for each place the app runs, such as localhost.",
				},
				logoutUri: {
					label: "Logout URIs",
					item: "Logout URI",
					placeholder: "https://example.com/logout",
					help: "Where people return after signing out. Add one for each place the app runs.",
				},
				secondFactorRequired: {
					label: "Require two-step sign-in",
					help: "Everyone who opens this app proves a code from their authenticator app, and sets one up if they have none. People already signed in are asked the next time the app renews their session.",
				},
				signInMaxAge: {
					label: "Ask to sign in again",
					none: "Only when the session ends, after 30 days",
					help: "People prove who they are again once their sign-in is this old. The app can ask sooner.",
				},
				addAddress: "Add another",
				removeAddress: "Remove",
				notifications:
					"How this app learns that someone signed out or deleted their account. All of it is optional.",
				backchannelLogoutUri: {
					label: "Back-channel logout URI",
					placeholder: "https://example.com/backchannel-logout",
					help: "This server calls it directly.",
				},
				backchannelLogoutSessionRequired: {
					label: "Send the session ID with back-channel logout tokens",
				},
				frontchannelLogoutUri: {
					label: "Front-channel logout URI",
					placeholder: "https://example.com/frontchannel-logout",
					help: "The person's browser loads it while they sign out.",
				},
				securityEventsUri: {
					label: "Account deletion URI",
					placeholder: "https://example.com/.well-known/security-events",
					help: "This server sends a signed event here when a person’s account is deleted, so the app deletes what it has about them. It is the account-purged event of OpenID RISC. Leave it empty to use /.well-known/security-events on the app’s own address.",
				},
				frontchannelLogoutSessionRequired: {
					label: "Send the session ID with front-channel logout requests",
				},
				support:
					"Lets an admin open this app as someone who allowed it. Set it only once the app shows who is there and limits what they can do.",
				supportUri: {
					label: "Support URI",
					placeholder: "https://example.com/auth/support",
					help: "Where the app starts signing the admin in.",
				},
				agents:
					"Lets people connect AI tools to this app. Set it only once the app checks the tokens this server gives them.",
				resourceUri: {
					label: "MCP address",
					placeholder: "https://example.com/mcp",
					help: "The address people give their AI tool. This server knows the app by it, so it has to match exactly.",
				},
				submit: "Save",
				cancel: "Cancel",
				invalid: "Not saved. Check the fields in red.",
				errors: {
					supportUri: "Enter a full web address, or leave this empty.",
					resourceUri: "Enter a full https address, or leave this empty.",
					resourceUriTaken: "Another client already uses this MCP address.",
					name: "Enter a name.",
					description: "Use at most 280 characters.",
					websiteUrl: "Enter a full web address, or leave this empty.",
					logoUrl: "Enter a full web address, or leave this empty.",
					redirectUri: "Enter a full address, like https://example.com/callback.",
					redirectUriTaken: "Another client already uses this redirect URI.",
					logoutUri: "Enter a full address, like https://example.com/logout.",
					securityEventsUri: "Enter a full web address, or leave this empty.",
					backchannelLogoutUri: "Enter a full web address, or leave this empty.",
					frontchannelLogoutUri: "Enter a full web address, or leave this empty.",
				},
			},
		},
		/** Asking a person to let an admin open one of their apps as them. */
		support: {
			documentTitle: "Support access to {$name} | Auth",
			title: "Support access",
			description: "Open one of {$name}'s apps as them, once they allow it.",
			requests: "Requests",
			actions: { open: "Open the app", end: "End access", cancel: "Cancel request" },
			form: {
				title: "Ask for access",
				app: { label: "App", help: "Only apps they use that support this." },
				reason: {
					label: "Reason",
					help: "They read it before they answer.",
					placeholder: "You wrote that your monitor shows as down, and we want to see why.",
				},
				scopes: {
					label: "What you need to do",
					help: "The app's permissions, in the words they read. Ask only for what helps.",
				},
				submit: "Send request",
				invalid: "Not sent. Check the fields in red.",
				errors: {
					app: "Choose one of their apps.",
					scopes: "Choose at least one permission.",
					reason: "Write a reason of 500 characters or fewer.",
					open: "They already have a request for this app. End it before asking again.",
				},
			},
			unavailable: {
				noApps: {
					title: "None of their apps support this",
					description:
						"An app can be opened this way once its client has a support URI and the person uses it.",
				},
				admin: {
					title: "Admins cannot be opened by another admin",
					description: "This keeps one admin's account from reaching the others.",
				},
			},
		},
		subjects: {
			documentTitle: "Users | Auth",
			title: "Users",
			description: "Everyone with an account on this server.",
			empty: {
				title: "No users here",
				description: "People appear here once they sign in for the first time.",
			},
			search: {
				label: "Search users",
				placeholder: "Name, username, email or number",
				found:
					".input {$count :number}\n.match $count\none {{{$count} user found}}\n* {{{$count} users found}}",
				clear: "Show everyone",
				empty: {
					title: "Nobody matches “{$search}”",
					description:
						"Try part of a name, a username or an email address, or a whole account number.",
				},
			},
			sections: {
				profile: "Profile",
				access: "Access",
			},
			table: {
				name: "User",
				createdAt: "Joined",
				actions: "Actions",
			},
			actions: {
				edit: "Edit",
				more: "More actions",
			},
			detail: {
				accountNumber: "Account number",
				id: "User ID",
				emailVerifiedAt: "Email verified",
				notVerified: "Not verified",
				locale: "Language",
				timezone: "Time zone",
				notSet: "Not set",
			},
			edit: {
				documentTitle: "Edit {$name} | Auth",
				title: "Edit user",
			},
			delete: {
				action: "Delete user",
				title: "Delete {$name}?",
				description:
					"This signs them out everywhere and removes their account and the access they gave to apps. This cannot be undone.",
				asked:
					"They asked to delete it, and it goes after {$date}. Signing in before then keeps it.",
			},
			form: {
				displayName: {
					label: "Display name",
					placeholder: "Ada Lovelace",
					help: "Their full name, a nickname, or anything they like. Two people can share it.",
				},
				username: {
					label: "Username",
					placeholder: "ada",
					help: "A name only they have, of letters, numbers and dashes. Changing it changes their picture's address too.",
				},
				email: {
					label: "Email address",
					help: "Only they can change it, from their profile.",
				},
				role: { label: "Role", help: "Admins can open this area and change anyone's account." },
				removePicture: { label: "Remove their picture" },
				emailVerified: { label: "The email address is verified" },
				submit: "Save",
				cancel: "Cancel",
				invalid: "Not saved. Check the fields in red.",
				errors: {
					displayName: "Enter a display name.",
					username:
						"Use only letters, numbers and dashes, starting and ending with a letter or number.",
					usernameTaken: "That username is already taken.",
				},
			},
			roles: {
				user: "User",
				admin: "Admin",
			},
			sessions: {
				title: "Active sessions",
				empty: {
					title: "No active sessions",
					description: "This person is not signed in anywhere.",
				},
				actions: {
					revoke: "Sign out",
					revokeAll: "Sign out everywhere",
				},
				confirm: {
					revoke: {
						title: "Sign out this device?",
						description: "{$device} has to sign in again to use their account.",
						confirm: "Sign out",
					},
					revokeAll: {
						title: "Sign out every device?",
						description: "This signs the person out everywhere. They have to sign in again.",
						confirm: "Sign out everywhere",
					},
				},
			},
			apps: {
				title: "Authorized apps",
				empty: {
					title: "No authorized apps",
					description: "This person has not signed in to any app yet.",
				},
			},
			connections: {
				title: "Connected accounts",
				empty: {
					title: "No connected accounts",
					description: "This person has not signed in through another provider.",
				},
				externalId: "Provider ID {$id}",
				disconnect: {
					action: "Disconnect",
					title: "Disconnect this account?",
					description:
						"{$name} will no longer sign them in. They can still use a code sent to their email, and we will email them about this. They stay signed in where they are.",
				},
			},
		},
	},

	account: {
		/** The product's name in the account area's top bar. */
		brand: "Auth by Sergio Xalambrí",
		breadcrumbsLabel: "Breadcrumb",
		nav: {
			/** Names the account area under the product's name, and first in its trails. */
			area: "Account",
			label: "Account navigation",
			items: {
				profile: "Profile",
				sessions: "Sessions",
				grants: "Apps",
				password: "Password",
				passkeys: "Passkeys",
				connections: "Connected accounts",
				twoStep: "Two-step",
				billing: "Billing",
				admin: "Admin",
			},
		},
	},

	/** What `/account/billing` says when it cannot hand the person to the payment platform. */
	billing: {
		documentTitle: "Billing | Auth",
		title: "Billing",
		unavailable: {
			title: "We could not open your billing page",
			description: "Nothing changed, and your plans keep working. Try again in a few minutes.",
			action: "Try again",
		},
		unverified: {
			title: "Confirm your email address first",
			description:
				"Your invoices are kept under your email address, so we need to know it is yours.",
			action: "Go to your profile",
		},
	},

	/** The sidebar around every signed-in page, shared by the account and admin areas. */
	shell: {
		skip: "Skip to content",
		open: "Open navigation",
		close: "Close navigation",
		collapse: "Collapse sidebar",
		menu: "{$name}, account menu",
		logout: "Logout",
		/** Leads to the app that sent the person to their account. */
		back: "Back to {$app}",
	},

	profile: {
		title: "Profile",
		description: "How you appear to the apps you sign in to.",
		view: {
			email: "Email",
			backupEmail: {
				label: "Backup email",
				none: "Not set. It gets you back in if you lose your email.",
				recovering: "In use to get in",
				add: "Add",
				addName: "Add a backup email",
				manage: "Manage",
				manageName: "Manage backup email",
			},
			locale: "Language",
			timezone: "Time zone",
			notSet: "Not set",
			/** What a person gives whoever helps them. */
			accountNumber: {
				label: "Account number",
				copy: "Copy account number",
				copied: "Copied",
			},
			/** The way to a copy of the person's data, right above deleting the account. */
			download: {
				title: "Download your data",
				description: "A copy of what we have about you.",
				action: "Download data",
			},
			/** The way to deleting the account, at the end of the page. */
			delete: {
				title: "Delete your account",
				description: "You can change your mind for 7 days.",
				action: "Delete account",
			},
			/** Badge beside an admin's own name. */
			admin: "Admin",
			actions: {
				changeEmail: "Change",
				changeEmailName: "Change email",
				edit: "Edit profile",
			},
			/**
			 * The badge beside the address states the verification state; the
			 * panel states what it costs and how to fix it.
			 */
			emailVerification: {
				verified: "Verified",
				unverified: "Unverified",
				title: "Confirm your email address",
				description:
					"This address has not been confirmed yet, so every app you sign in to is told it is unverified.",
				action: "Send a verification email",
				sent: "Verification email sent. The link in it works for {$minutes} minutes.",
				/**
				 * Framed as confirmation a link is already on its way, since the
				 * earlier one stays valid for the rest of this window.
				 */
				cooldown:
					"A verification email was sent to you in the last few minutes. The link in it still works — check your inbox.",
				failed: "The verification email could not be sent. Please try again in a moment.",
			},
		},
		/** Shown under the username while it is typed, here and at onboarding. */
		usernameCheck: { available: "That username is available." },
		edit: {
			title: "Edit profile",
			description: "Apps you sign in to can use what you set here.",
			form: {
				displayName: {
					label: "Display name",
					placeholder: "John Doe",
					description:
						"Your full name, a nickname, or anything you like. You can share it with someone else.",
				},
				username: {
					label: "Username",
					placeholder: "johndoe",
					description:
						"A name only you have, of letters, numbers and dashes. Changing it changes your picture's address too.",
				},
				locale: {
					label: "Language",
					description: "Apps that are translated into it can use it for you.",
				},
				timezone: {
					label: "Time zone",
					description: "Apps show dates and times in it, even while you travel.",
				},
				/** Shown in either list while there is no choice. */
				choose: "Choose one",
				/** Said when a search of either list finds nothing. */
				noMatch: "Nothing matches",
				submit: "Save changes",
				cancel: "Cancel",
			},
			errors: {
				locale: "Choose a language from the list.",
				timezone: "Choose a time zone from the list.",
				displayName: "Enter your display name.",
				username:
					"Use only letters, numbers and dashes, starting and ending with a letter or number.",
				usernameTaken: "That username is already taken.",
			},
		},
	},

	grants: {
		title: "Authorized apps",
		description: "Apps that can sign you in with this account. Revoke access at any time.",
		empty: {
			title: "No authorized apps yet",
			description: "Apps you sign in to with this account are listed here.",
		},
		authorizedOn: "Authorized {$date}",
		agents: {
			title: "AI tools",
			description:
				"Tools you connected to one of your apps. Each stops by itself after 30 days without use.",
			uses: "Uses {$app}",
			connectedOn: "Connected {$date}",
			disconnect: "Disconnect",
			confirm: {
				title: "Disconnect {$agent}?",
				description:
					"It stops using {$app} within 15 minutes. To use it again, connect it from the tool.",
			},
		},
		actions: {
			revoke: "Revoke access",
			support: "See requests",
		},
		confirm: {
			cancel: "Cancel",
			revoke: {
				title: "Revoke access?",
				description:
					"{$client} loses access to your account and you are signed out of it. It asks for your permission again next time.",
				confirm: "Revoke access",
			},
		},
	},

	/** Admins asking to open an app as the person, in their account and on their admin page. */
	support: {
		documentTitle: "Support access | Auth",
		title: "Support access",
		description: "Requests from our team to open one of your apps as you, to help you with it.",
		titles: {
			waiting: "{$admin} wants to open {$app} as you",
			allowed: "{$admin} can open {$app} as you",
			past: "{$admin} asked to open {$app} as you",
		},
		/** The notice on the profile and the list of apps, and the count in the sidebar. */
		waiting: {
			count:
				".input {$count :number}\n.match $count\none {{{$count} request to answer}}\n* {{{$count} requests to answer}}",
			many: "Support has {$count} requests for you to answer",
			description: "Allow or decline it before {$date}.",
			manyDescription: "The first one closes on {$date}.",
			action: "Answer",
		},
		sections: { waiting: "Waiting for your answer", current: "Allowed now", past: "Earlier" },
		actions: { allow: "Allow", decline: "Decline", end: "End access" },
		facts: {
			askedBy: "Asked by {$admin}",
			answerBy: "Closes on {$date}",
			openBy: "Until {$date}",
			neverOpened: "Never opened",
			lastOpened: "Last opened on {$date}",
		},
		status: {
			waiting: "Waiting",
			allowed: "Allowed",
			declined: "Declined",
			ended: "Ended",
			expired: "Expired",
		},
		empty: {
			title: "No requests",
			description: "When our team asks to open one of your apps as you, you answer here.",
		},
	},

	/**
	 * The passkeys page. Removing a passkey never locks anyone out, since an emailed code
	 * always works, so its confirmation says so instead of warning.
	 */
	/** Asked once per app of someone already signed in. */
	continueTo: {
		title: "Continue to {$client}",
		signedInAs: "You are signed in as",
		submit: "Continue",
		otherAccount: "Use another account",
		returnsTo: "You will go to {$host}.",
	},

	/** What an app offers until it lists its own permissions. */
	appScopes: {
		view: "See everything you can see in {$app}",
		change: {
			label: "Make changes",
			help: "Adding, editing and deleting things in {$app} as you.",
		},
	},

	/** An AI tool asking to use one of the person's apps. */
	agentRequest: {
		title: "Let {$agent} use {$app}?",
		description: "{$agent} is an AI tool from {$host}.",
		signedInAs: "You are signed in as",
		given: "It will be able to:",
		alsoChoose: "You can also let it:",
		choose: "Choose what it can do:",
		local:
			"The answer goes to a program on this computer. Only allow it if you started connecting {$agent} yourself just now.",
		returnsTo: "You will go to {$host}.",
		allow: "Allow",
		deny: "Don't allow",
		otherAccount: "Use another account",
		later: "You can disconnect it at any time from your account.",
	},

	passkeyOffer: {
		title: "Sign in faster next time",
		description:
			"Add a passkey and sign in with your fingerprint, face or device PIN, with no code to wait for.",
		enrol: "Add a passkey",
		password: "Create a password",
		skip: "Not now",
		returnsTo: "Either way, you will go back to {$host}.",
	},

	passwordOffer: {
		title: "Create a password",
		password: "New password",
		rule: "Use at least {$minLength} characters.",
		strength: {
			label: "Password strength",
			weak: "Weak. Make it longer, or use a few unrelated words.",
			fair: "Fair. A few more characters would make it strong.",
			strong: "Strong.",
		},
		suggest: {
			offer: "Suggest one",
			another: "Try another",
			copy: "Copy",
			copied: "Copied.",
			keep: "Keep it somewhere safe before you continue.",
		},
		submit: "Save password",
		codes: {
			description: "You don't need a password. We can email you a code each time you sign in.",
			submit: "Use emailed codes",
		},
	},

	/** Asked before adding a password after signing in with another provider. */
	passwordConfirm: {
		title: "Confirm your email first",
		description:
			"A password signs in with {$address}, so we will email you a code to check it is yours.",
		sent: "Type the 6-digit code we sent to {$address}.",
		send: "Email me a code",
		code: "6-digit code",
		submit: "Continue",
		back: "Back",
	},

	/** Asked before another provider's account signs in with an address nobody proved yet. */
	connectConfirm: {
		title: "Confirm your email",
		sent: "Type the 6-digit code we sent to {$address} to continue with {$provider}.",
		ask: "We will send a 6-digit code to {$address} so you can continue with {$provider}.",
		help: "Not there yet? Check your spam folder. You can ask for another code 10 minutes after we sent this one.",
		limited: "We already sent several codes to this address. Wait 15 minutes and try again.",
		send: "Send a new code",
		code: "6-digit code",
		submit: "Continue",
		back: "Sign in another way",
	},

	/** The picture control, on the onboarding and profile forms. */
	picture: {
		label: "Picture",
		hint: "Apps show it beside your name.",
		add: "Add a photo",
		change: "Change photo",
		remove: "Remove photo",
		keep: "Keep photo",
		camera: {
			title: "Take a photo",
			starting: "Allow the camera if your browser asks.",
			live: "Center your face in the circle.",
			taken: "Use this photo, or take another one.",
			blocked: "The camera is blocked. Allow it for this site in your browser, then try again.",
			unavailable:
				"The camera did not start. Close other apps that may be using it, then try again.",
			take: "Take photo",
			use: "Use photo",
			retake: "Take another",
			tryAgain: "Try again",
			cancel: "Cancel",
		},
		/** Said to its owner while only they see it. */
		waiting: {
			title: "Only you can see your new picture",
			description: "Everyone else sees it once we have checked it, usually in a minute.",
		},
		/** Said once the check refused it. */
		refused: {
			title: "Your picture cannot be used",
			description: "Nobody else saw it. You can choose another one.",
		},
		errors: {
			type: "Choose a PNG, JPEG or WebP image.",
			size: "That picture is too large. Choose one of up to 1 MB and 6 megapixels.",
			damaged: "That picture could not be read. Choose another one.",
			matched: "That picture cannot be used. Choose another one.",
			unchecked: "We could not check that picture. Choose it again in a moment.",
			again: "Choose your picture again. It was not saved.",
		},
	},

	/** The last step for a new account. Every field is optional. */
	onboarding: {
		title: "What should we call you?",
		description: "Everything here is optional, and you can change it later.",
		displayName: { label: "Display name" },
		username: { label: "Username" },
		submit: "Continue",
		returnsTo: "Next, you will go back to {$host}.",
		errors: {
			tooLong: "Use 80 characters or fewer.",
			username:
				"Use only letters, numbers and dashes, starting and ending with a letter or number.",
			usernameTaken: "That username is already taken. Try another.",
		},
	},

	connections: {
		title: "Connected accounts",
		description:
			"Accounts at other services that sign you in here. Their email can be different from yours.",
		count: ".input {$count :number}\n.match $count\n0 {{Not connected}}\n* {{{$count} connected}}",
		connect: "Connect",
		another: "Connect another",
		unnamed: "Your {$provider} account",
		connectedOn: "Connected on {$date}",
		lastUsedOn: "Last used on {$date}",
		neverUsed: "Not used since",
		results: {
			connected: "Your {$provider} account is connected. You can sign in with it from now on.",
			already: "That {$provider} account was already connected.",
			taken:
				"That {$provider} account is connected to another account here. Disconnect it there first, or choose a different one.",
			failed: "Your {$provider} account was not connected. Try again when you are ready.",
		},
		disconnect: {
			action: "Disconnect",
			title: "Disconnect this account?",
			description:
				"{$name} will no longer sign you in. You can still sign in with a code sent to your email.",
			submit: "Disconnect",
		},
		cancel: "Cancel",
	},

	/** The account page that changes a password, or says how to get one. */
	changeEmail: {
		title: "Email address",
		description: "You sign in with it, and the apps you use receive it.",
		current: "Current address",
		next: "New address",
		hint: "We will send a 6-digit code to it. Nothing changes until you type the code.",
		send: "Send a code",
		cancel: "Cancel",
		code: {
			label: "6-digit code",
			sent: "We sent it to {$address}. Nothing changes until you type it.",
			submit: "Change address",
			restart: "Use another address",
		},
		errors: {
			invalid: "Enter an email address, like name@example.com.",
			same: "That is already your address.",
			taken: "Another account uses that address. Choose a different one.",
			limited: "We already sent several codes to that address. Wait 15 minutes and try again.",
		},
		changed: {
			title: "Your address is now {$address}",
			warned:
				"We told your old address, which can undo the change for 7 days. Apps show the new one the next time they ask for your details.",
			quiet: "Apps show the new one the next time they ask for your details.",
			action: "Back to your profile",
		},
	},

	/** The account page for the address that only gets its person back in. */
	backupEmail: {
		title: "Backup email",
		description: "If you can no longer read your email, this address gets you back in.",
		next: "Backup address",
		hint: "Use one you will still have if you lose the main one. It never signs you in.",
		send: "Send a code",
		cancel: "Cancel",
		code: {
			label: "6-digit code",
			sent: "We sent it to {$address}. The address is added once you type it.",
			submit: "Add address",
			restart: "Use another address",
		},
		errors: {
			same: "That is your main address. Use a different one.",
			taken: "That address belongs to another account. Use a different one.",
		},
		set: {
			help: "Getting back in with it takes 3 days, and we tell your main address first.",
			remove: "Remove",
			removeName: "Remove backup email",
		},
		recovering: {
			waiting: "Someone is getting into your account with it. They can finish from {$date}.",
			open: "Someone can now get into your account with it.",
			stop: "Stop it",
		},
	},

	/** Getting back into an account with its backup address, from the sign-in page. */
	/** The check that keeps bots off the forms that email an address somebody typed. */
	botCheck: {
		errors: {
			missing:
				"We could not tell that you are a person. Finish the check below, then try again. If you do not see it, something in your browser is blocking it.",
			refused: "That check did not work. Do it once more, then try again.",
		},
		/** Shown while a form that was sent early waits for the check. */
		waiting: "Checking that you are a person. This takes a moment.",
		noscript: {
			signIn:
				"Signing in with your email needs JavaScript. Turn it on, or continue with GitHub below.",
			form: "This form needs JavaScript. Turn it on and reload the page.",
		},
	},

	recover: {
		link: "Cannot read that email anymore?",
		title: "Get back into your account",
		description: "Use the backup email you added to your profile.",
		/** Said instead to someone who tried to sign in with a backup address. */
		fromSignIn:
			"The address you typed is a backup email. It does not sign you in, but it can get you back in.",
		address: { label: "Backup email", placeholder: "you@example.com" },
		send: "Send a code",
		back: "Back to sign in",
		code: {
			title: "Enter the code we sent",
			description: "It went to {$address}.",
			label: "6-digit code",
			submit: "Continue",
			restart: "Use another address",
		},
		none: {
			title: "No account has that backup email",
			description:
				"You may have added another address. Without a backup email, only a passkey, your password or a connected account gets you in.",
			action: "Try another address",
		},
		waiting: {
			title: "You can get in from {$day}",
			description: "We told your main address, in case this was not you.",
			confirmed: "You confirmed your backup email",
			wait: "Wait until {$date}",
			stop: "Anyone who reads your main address can stop it before then.",
			again: "Come back to this page",
			confirm: "Confirm your backup email again. It becomes your main address.",
			action: "Back to sign in",
		},
		done: {
			title: "You are back in",
			description:
				"Your account now uses {$address}, and everyone was signed out. Your earlier address can undo this for 7 days.",
			action: "Sign in",
		},
	},

	/** The link in the warning sent while a recovery waits. */
	recoverStop: {
		documentTitle: "Stop the recovery",
		confirm: {
			title: "Stop them from getting in?",
			description: "Nothing about your account changes, and it keeps its backup email.",
			submit: "Stop it",
		},
		stopped: {
			title: "Nobody is getting in",
			description:
				"If it was not you, someone else reads your backup email. Remove it from your profile.",
		},
		over: {
			title: "There is nothing to stop",
			description: "It was already stopped or finished, or the link is incomplete.",
		},
		action: "Open backup email",
	},

	/** The link in the warning an earlier address gets. */
	emailUndo: {
		documentTitle: "Undo the change of address",
		confirm: {
			title: "Get your account back?",
			description:
				"Your account goes back to this email address. Everyone is signed out, and any passkey, password or connected account added since the change is removed.",
			submit: "Undo the change",
		},
		done: {
			title: "Your account is yours again",
			description:
				"It uses this email address again, and everyone was signed out. Sign in with a code, then add a passkey.",
			action: "Sign in",
		},
		over: {
			title: "There is nothing to undo",
			description: "The change was already undone, its 7 days are over, or the link is incomplete.",
		},
	},

	download: {
		title: "Download your data",
		description: "A ZIP file with what we have about you, and your picture if you uploaded one.",
		contents: {
			title: "What is in it",
			profile: "Your name, username, email addresses, language and time zone",
			signIn:
				"Your passkeys and connected accounts, and whether you have a password and two-step sign-in",
			sessions: "Where you are signed in, with each IP address and browser",
			apps: "The apps you use and the AI tools you connected",
			support: "Requests from support to open an app as you",
			activity: "What you did here in the last 90 days, and what was done to your account",
			secrets: "Passwords, keys and codes are left out, so nobody can sign in with the file.",
		},
		apps: "Each app has its own data about you. Ask the app for that.",
		submit: "Download",
	},

	deleteAccount: {
		title: "Delete your account",
		description:
			"You are signed out everywhere, and we delete the account after 7 days. Sign in before then if you want to keep it.",
		apps: {
			title: "What you lose",
			description: "You can no longer sign in to these apps with this account.",
			told: "We ask it to delete what it has about you.",
			untold: "It may keep what it has about you. Ask it to delete that.",
			none: "You have not used this account in any app.",
		},
		own: {
			title: "Deleted from here",
			details: "Your name, picture, email address and username",
			access: "Your passkeys, password, connected accounts and two-step sign-in",
			tools: "The access of every AI tool you connected",
			download: "Download a copy first",
			invoices: "Past invoices stay with our payment provider.",
		},
		plan: {
			title: "You have a paid plan",
			description: "Cancel it first, so you are not charged for something you can no longer open.",
			action: "Open Billing",
		},
		unknownPlan: {
			title: "We cannot check your plan right now",
			description: "We make sure nothing keeps charging you first. Try again in a few minutes.",
			action: "Try again",
		},
		submit: "Delete my account",
		cancel: "Cancel",
		requested: {
			title: "Your account will be deleted",
			description:
				"You were signed out everywhere. We delete the account after {$date}. To keep it, sign in before then.",
			action: "Sign in to keep it",
		},
	},

	/** Asked on signing in to an account that waits to be deleted. */
	keepAccount: {
		title: "Keep your account?",
		description: "You asked us to delete it, and we will after {$date}. Keep it to sign in.",
		keep: "Keep my account",
		leave: "Delete it as planned",
		left: {
			title: "Your account will be deleted",
			description: "Nothing changed. We delete it after {$date}.",
		},
	},

	changePassword: {
		title: "Password",
		description: "Changing it signs you out everywhere except here.",
		current: "Current password",
		submit: "Change password",
		errors: {
			missing: "Enter your current password and a new one.",
			current: "That is not your current password. Try again.",
		},
		changed: {
			title: "Password changed",
			description: "Everything else that was signed in to your account has been signed out.",
			action: "Review your sessions",
		},
		none: {
			title: "You have no password",
			description:
				"You sign in without one. If you want one, we will email you a link to create it. Using the link signs you out everywhere.",
			submit: "Email me a link",
		},
	},

	passkeys: {
		title: "Passkeys",
		description:
			"Sign in with your fingerprint, face or device PIN instead of a code. A passkey stays on your device, or syncs through your password manager.",
		empty: {
			title: "You have no passkeys yet",
			description: "Add one to sign in without waiting for a code.",
		},
		addedOn: "Added on {$date}",
		lastUsedOn: "Last used on {$date}",
		neverUsed: "Never used",
		suspended: "Suspended",
		enrol: {
			label: "Add a passkey",
			unsupported: "This browser cannot create passkeys.",
			failed: "No passkey was added. Try again when you are ready.",
		},
		errors: {
			challenge: "That took too long. Try adding the passkey again.",
			rejected: "That passkey could not be added. Try again.",
			duplicate: "That passkey is already on your account.",
			invalid: "Enter a name of up to 64 characters.",
		},
		rename: {
			action: "Rename",
			title: "Rename passkey",
			field: "Name",
			submit: "Save",
		},
		remove: {
			action: "Remove",
			title: "Remove this passkey?",
			description:
				"{$name} will no longer sign you in. You can still sign in with a code sent to your email.",
			submit: "Remove passkey",
		},
		cancel: "Cancel",
	},

	/** The name of one box of a code field. */
	codeField: { digit: "Digit {$position} of {$length}" },

	/** The button every password field carries. */
	passwordField: { show: "Show password" },

	/** The second step of a sign-in, its setup and its recovery. */
	twoStep: {
		copy: "Copy",
		copied: "Copied",
		otherAccount: "Use another account",
		verify: {
			title: "Enter your code",
			description: "Open your authenticator app and type the code it shows for Auth.",
			label: "6-digit code",
			submit: "Continue",
			useRecovery: "Use a recovery code",
		},
		recovery: {
			title: "Enter a recovery code",
			description:
				"Use one of the codes you saved when you set up two-step sign-in. Each one works once.",
			label: "Recovery code",
			useApp: "Use my authenticator app",
			lost: "I don't have a recovery code either",
		},
		setup: {
			title: "Set up two-step sign-in",
			required:
				"{$client} asks for a code from an authenticator app as well. You set it up once, for every app.",
			description: "Use an app such as 1Password, Google Authenticator or Microsoft Authenticator.",
			scan: "Scan this with your authenticator app",
			qr: "QR code that adds this account to your authenticator app",
			key: "Can't scan it? Type this setup key in your app instead.",
			open: "Add it to the app on this device",
			code: "Type the 6-digit code it shows",
			submit: "Turn on",
			cancel: "Back to your account",
		},
		codes: {
			title: "Save your recovery codes",
			description:
				"If you lose your phone, one of these gets you in. They are shown only now, so keep them in your password manager or on paper.",
			list: "Recovery codes",
			copy: "Copy all",
			print: "Print",
			/** The page the codes print as, kept on paper. */
			sheet: {
				service: "Auth for sergiodxa.com",
				title: "Recovery codes for {$address}",
				instructions:
					"Use one when you don't have your authenticator app. Each code works once, so tick its box after you use it.",
				created: "Printed on {$date}. New codes replace these.",
			},
			submit: "I saved them, continue",
			done: "I saved them",
		},
		reset: {
			title: "Reset two-step sign-in",
			now: "We will email you a code first. Then you can set up a new authenticator app right away.",
			later:
				"We will email you a code first. Then there is a wait of 3 days, and we warn you by email in case it wasn't you asking.",
			sent: "Type the 6-digit code we sent to {$address}.",
			send: "Email me a code",
			submit: "Continue",
			back: "Back to the code",
			waiting: {
				title: "Come back on {$day}",
				description: "The wait keeps someone who got into your email from taking your account.",
				confirmed: "You confirmed your email",
				wait: "Wait until {$date}",
				stop: "We emailed you a link that stops the reset, in case it wasn't you.",
				again: "Sign in again and finish the reset",
				choose: 'Choose "{$recovery}", then "{$lost}".',
			},
		},
		cancel: {
			documentTitle: "Stop the reset",
			review: "Review my account",
			confirm: {
				title: "Stop this reset?",
				description: "Your two-step sign-in stays exactly as it is.",
				submit: "Stop the reset",
			},
			stopped: {
				title: "The reset was stopped",
				description:
					"Whoever asked for it can read your email. Change your email password, and review where you are signed in.",
			},
			over: {
				title: "There is nothing to stop",
				description: "This reset was already stopped or finished, or the link is incomplete.",
			},
		},
		account: {
			title: "Two-step sign-in",
			description:
				"A code from your phone, asked for by the apps that need more than one proof it's you.",
			code: "Code from your app, or a recovery code",
			cancel: "Cancel",
			off: {
				title: "Two-step sign-in is off",
				description:
					"Set it up before an app asks you to. Only the apps that require it will ask for a code.",
				action: "Set it up",
			},
			app: { name: "Authenticator app", help: "Last used on {$date}" },
			codes: { name: "Recovery codes", help: "Codes left: {$count}" },
			replace: {
				action: "Replace",
				title: "Replace your authenticator app",
				description: "The current one keeps working until you confirm the new one.",
				submit: "Continue",
			},
			newCodes: {
				action: "Get new codes",
				title: "Get new recovery codes",
				description: "Your current codes stop working.",
				submit: "Get new codes",
			},
			turnOff: {
				action: "Turn off",
				title: "Turn off two-step sign-in?",
				description: "An app that requires it will ask you to set it up again.",
				submit: "Turn off",
			},
			reset: {
				message:
					"Someone asked to reset your two-step sign-in. They can finish from {$date}. If it wasn't you, stop it.",
				cancel: "Stop the reset",
			},
		},
		errors: {
			invalid:
				"That code is not right. Codes change every 30 seconds and work once, so try the next one.",
			invalidRecovery: "That is not one of your unused recovery codes. Check it and try again.",
			locked: "Too many wrong codes. Try again in {$minutes} minutes, or use a recovery code.",
			missing: "This setup expired. Scan the new QR code and try again.",
		},
	},
};
