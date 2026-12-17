# The check that keeps bots off the three signed-out forms that mail an address somebody
# typed: the first step of sign-in, /recover and /password/forgot. Each test types an
# address, submits right away and lands on the next page, which is what a person gets
# whether the server has Cloudflare's test keys (the widget passes on its own) or none
# (the forms have no check). What a refused check shows is covered by the router tests,
# since no key passes one test and refuses the next.

test "a person gets a sign-in code past the check" {
	given {
		seed_code_client
	}
	when {
		browser.navigate "http://localhost:3002/authorize?response_type=code&client_id=aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa&redirect_uri=http://localhost:3002/.well-known/openid-configuration&state=spec-bot-check&scope=openid+email"
		browser.fill textbox "Email address" with "spec-bot-check@spec.test"
		browser.click button "Continue"
	}
	then {
		eventually within 10s {
			expect browser.heading "Check your email"
		}
	}
}

test "a person gets a recovery code past the check" {
	when {
		browser.open "http://localhost:3002/recover"
		browser.fill textbox "Backup email" with "spec-bot-check-backup@spec.test"
		browser.click button "Send a code"
	}
	then {
		eventually within 10s {
			expect browser.heading "Enter the code we sent"
		}
	}
}

test "a person asks for a reset link past the check" {
	when {
		browser.open "http://localhost:3002/password/forgot"
		browser.fill textbox "Email address" with "spec-bot-check@spec.test"
		browser.click button "Send reset link"
	}
	then {
		eventually within 10s {
			expect browser.heading "Check your inbox"
		}
	}
}
