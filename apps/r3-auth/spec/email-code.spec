# post /authorize/email, form /authorize/code and post /authorize/code/cancel —
# sign-in by email one-time code, continuing the authorization request /authorize
# parked in the session. Every route answers only for a browser with a parked
# request, so the anonymous contract below is one refusal each; the code itself
# reaches only the inbox, so the step past it is covered by the router tests.

# POST /authorize/email with no parked request: a bodyless post carries no session
# cookie, so the request is refused before the address is read and nothing is mailed.
test "POST /authorize/email refuses a code request with no parked authorization request" {
	when {
		let result = http.post "http://localhost:3002/authorize/email"
	}
	then {
		expect result.status 400
		expect result.json.message "Invalid request"
	}
}

# GET /authorize/code with no parked request: there is no sign-in to show a code
# form for.
test "GET /authorize/code refuses a browser with no parked authorization request" {
	when {
		let result = http.get "http://localhost:3002/authorize/code"
	}
	then {
		expect result.status 400
		expect result.json.message "Invalid request"
	}
}

# POST /authorize/code with no parked request: refused before any code is checked,
# so a guess with no session behind it never touches a stored code.
#
# seeded happy path: with a parked request and the code mailed to this browser,
# POST signs the person in, creating their account on first use, and answers the
# authorization request at the client's redirect URI.
test "POST /authorize/code refuses a code with no parked authorization request" {
	when {
		let result = http.post "http://localhost:3002/authorize/code"
	}
	then {
		expect result.status 400
		expect result.json.message "Invalid request"
	}
}

# POST /authorize/code/cancel with no parked request: nothing to return to.
test "POST /authorize/code/cancel refuses a browser with no parked authorization request" {
	when {
		let result = http.post "http://localhost:3002/authorize/code/cancel"
	}
	then {
		expect result.status 400
		expect result.json.message "Invalid request"
	}
}

# The first step through a real browser: the sign-in page leads with the email form,
# and submitting an address lands on the code step, which names the address and
# offers the code field. The page reads the same whether or not the address has an
# account, so an unregistered address exercises exactly what a registered one would.
test "the sign-in page mails a code and moves to the code step" {
	given {
		seed_code_client
	}
	when {
		browser.navigate "http://localhost:3002/authorize?response_type=code&client_id=aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa&redirect_uri=http://localhost:3002/.well-known/openid-configuration&state=spec-email-code&scope=openid+email"
		browser.fill textbox "Email address" with "spec-email-code@spec.test"
		browser.click button "Email me a sign-in code"
	}
	then {
		expect browser.heading "Check your email"
		expect browser.element textbox "Sign-in code"
		expect browser.button "Sign in"
		expect browser.button "Use a different email"
	}
}
