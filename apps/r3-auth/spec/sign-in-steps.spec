# form /authorize/password, form /authorize/password/new,
# form /authorize/password/confirm and form /authorize/onboarding —
# the steps of a sign-in past the first one. Each needs what an earlier step proved, so a
# browser arriving without it starts again on the sign-in page. Creating an account needs
# a mailed code, so the steps after one are covered by the router tests.

test "GET /authorize/password starts over without an address" {
	when {
		browser.open "http://localhost:3002/authorize/password"
	}
	then {
		assert_on_sign_in_page
	}
}

test "POST /authorize/password signs nobody in without a parked request" {
	when {
		let result = http.post "http://localhost:3002/authorize/password"
	}
	then {
		expect result.status 200
		expect html.button result.text "Continue with GitHub"
	}
}

test "GET /authorize/password/new starts over without a proved sign-in" {
	when {
		browser.open "http://localhost:3002/authorize/password/new"
	}
	then {
		assert_on_sign_in_page
	}
}

test "POST /authorize/password/new stores nothing without a proved sign-in" {
	when {
		let result = http.post "http://localhost:3002/authorize/password/new"
	}
	then {
		expect result.status 200
		expect html.button result.text "Continue with GitHub"
	}
}

test "GET /authorize/password/confirm starts over without a proved sign-in" {
	when {
		browser.open "http://localhost:3002/authorize/password/confirm"
	}
	then {
		assert_on_sign_in_page
	}
}

test "POST /authorize/password/confirm mails nothing without a proved sign-in" {
	when {
		let result = http.post "http://localhost:3002/authorize/password/confirm"
	}
	then {
		expect result.status 200
		expect html.button result.text "Continue with GitHub"
	}
}

test "GET /authorize/onboarding starts over without a new account" {
	when {
		browser.open "http://localhost:3002/authorize/onboarding"
	}
	then {
		assert_on_sign_in_page
	}
}

test "POST /authorize/onboarding changes nothing without a new account" {
	when {
		let result = http.post "http://localhost:3002/authorize/onboarding"
	}
	then {
		expect result.status 200
		expect html.button result.text "Continue with GitHub"
	}
}

# An address whose account has a password is asked for it, with a code by email beside it.
test "the sign-in page asks for the password of an account that has one" {
	given {
		seed_code_client
		seed_accounts
	}
	when {
		browser.navigate "http://localhost:3002/authorize?response_type=code&client_id=aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa&redirect_uri=http://localhost:3002/.well-known/openid-configuration&state=spec-password&scope=openid+email"
		browser.fill textbox "Email address" with "spec-user@spec.test"
		browser.click button "Continue"
	}
	then {
		eventually within 10s {
			expect browser.heading "Enter your password"
		}
		expect browser.button "Email me a code instead"
		expect browser.button "Use a different email"
		expect browser.link "Forgot your password?"
	}
}

test "GET /usernames/availability tells a signed-out visitor nothing" {
	when {
		let result = http.get "http://localhost:3002/usernames/availability?username=spec-refresh"
	}
	then {
		expect result.status 401
	}
}
