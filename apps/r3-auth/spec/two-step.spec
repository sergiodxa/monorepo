# form /authorize/two-step and the pages under it, form /two-step/reset/cancel and form
# /account/two-step — two-step sign-in. Passing the second step needs an authenticator and
# a mailed code, so those paths are covered by the router tests, which hold the secret an
# app would. This file asserts that no page past the first step opens without one.

test "GET /authorize/two-step starts over with no sign-in held" {
	when {
		browser.open "http://localhost:3002/authorize/two-step"
	}
	then {
		assert_on_sign_in_page
	}
}

test "POST /authorize/two-step starts over with no sign-in held" {
	when {
		let result = http.post "http://localhost:3002/authorize/two-step"
	}
	then {
		expect result.status 200
		expect html.button result.text "Continue with GitHub"
	}
}

test "GET /authorize/two-step/setup starts over with no sign-in held" {
	when {
		browser.open "http://localhost:3002/authorize/two-step/setup"
	}
	then {
		assert_on_sign_in_page
	}
}

test "POST /authorize/two-step/setup starts over with no sign-in held" {
	when {
		let result = http.post "http://localhost:3002/authorize/two-step/setup"
	}
	then {
		expect result.status 200
		expect html.button result.text "Continue with GitHub"
	}
}

test "GET /authorize/two-step/recovery-codes starts over with no sign-in held" {
	when {
		browser.open "http://localhost:3002/authorize/two-step/recovery-codes"
	}
	then {
		assert_on_sign_in_page
	}
}

test "POST /authorize/two-step/recovery-codes starts over with no sign-in held" {
	when {
		let result = http.post "http://localhost:3002/authorize/two-step/recovery-codes"
	}
	then {
		expect result.status 200
		expect html.button result.text "Continue with GitHub"
	}
}

test "GET /authorize/two-step/reset starts over with no sign-in held" {
	when {
		browser.open "http://localhost:3002/authorize/two-step/reset"
	}
	then {
		assert_on_sign_in_page
	}
}

test "POST /authorize/two-step/reset starts over with no sign-in held" {
	when {
		let result = http.post "http://localhost:3002/authorize/two-step/reset"
	}
	then {
		expect result.status 200
		expect html.button result.text "Continue with GitHub"
	}
}

test "GET /two-step/reset/cancel has nothing to stop without a link" {
	when {
		browser.open "http://localhost:3002/two-step/reset/cancel"
	}
	then {
		expect browser.heading "There is nothing to stop"
	}
}

test "POST /two-step/reset/cancel stops nothing without a link" {
	when {
		let result = http.post "http://localhost:3002/two-step/reset/cancel"
	}
	then {
		expect result.status 400
	}
}

test "GET /account/two-step redirects an anonymous visitor to sign-in" {
	when {
		browser.open "http://localhost:3002/account/two-step"
	}
	then {
		assert_on_sign_in_page
	}
}

test "GET /account/two-step/setup redirects an anonymous visitor to sign-in" {
	when {
		browser.open "http://localhost:3002/account/two-step/setup"
	}
	then {
		assert_on_sign_in_page
	}
}

# Signed in with two-step sign-in off, which is how every seeded account starts.
test "the account page leads to setting two-step sign-in up" {
	given {
		login "spec-user@spec.test" "correct horse battery"
	}
	when {
		browser.navigate "http://localhost:3002/account/two-step"
		browser.click link "Set it up"
	}
	then {
		eventually {
			expect browser.heading "Set up two-step sign-in"
			expect browser.button "Turn on"
		}
	}
}
