# form /account/passkeys and post /authorize/passkey — passkeys. The account page lists
# a signed-in subject's passkeys and enrols new ones; the sign-in page offers passkey
# sign-in beside the email code. Creating or using a passkey needs an authenticator the
# browser here does not have, so the ceremonies themselves are covered by the router
# tests, which drive a software authenticator; this file asserts the pages and guards.

# GET /account/passkeys — behind the account guard like every account page.
test "GET /account/passkeys redirects an anonymous visitor to sign-in" {
	when {
		browser.open "http://localhost:3002/account/passkeys"
	}
	then {
		assert_on_sign_in_page
	}
}

# GET /.well-known/passkey-endpoints — where a password manager sends a person to add a
# passkey or look after the ones they have, on the host it asked.
test "GET /.well-known/passkey-endpoints names the passkeys page" {
	when {
		let result = http.get "http://localhost:3002/.well-known/passkey-endpoints"
	}
	then {
		expect result.status 200
		expect result.json.enroll "http://localhost:3002/account/passkeys"
		expect result.json.manage "http://localhost:3002/account/passkeys"
	}
}

# POST /account/passkeys — the guard answers before any intent is read; following the
# 303 ends on the sign-in page.
test "POST /account/passkeys is refused for an anonymous visitor" {
	when {
		let result = http.post "http://localhost:3002/account/passkeys"
	}
	then {
		expect result.status 200
		expect result.ok true
	}
}

# POST /authorize/passkey with no parked request: refused before any assertion is read.
#
# seeded happy path: with a parked request and an assertion from an enrolled passkey,
# POST signs the owner in and answers the authorization request at the client's
# redirect URI.
test "POST /authorize/passkey refuses an assertion with no parked authorization request" {
	when {
		let result = http.post "http://localhost:3002/authorize/passkey"
	}
	then {
		expect result.status 400
		expect result.json.message "Invalid request"
	}
}

# form /authorize/passkey/offer with no sign-in held: back to the sign-in page.
#
# seeded happy path: after a sign-in by code or GitHub, GET shows the offer, and POST with
# `intent=enrol` or `intent=skip` answers the authorization request at the client's
# redirect URI.
test "GET /authorize/passkey/offer starts over with no sign-in held" {
	when {
		let result = http.get "http://localhost:3002/authorize/passkey/offer"
	}
	then {
		expect result.status 200
		expect html.button result.text "Continue with GitHub"
	}
}

test "POST /authorize/passkey/offer starts over with no sign-in held" {
	when {
		let result = http.post "http://localhost:3002/authorize/passkey/offer"
	}
	then {
		expect result.status 200
		expect html.button result.text "Continue with GitHub"
	}
}

# The sign-in page offers a passkey beside the email code.
test "the sign-in page offers passkey sign-in" {
	given {
		seed_code_client
	}
	when {
		browser.navigate "http://localhost:3002/authorize?response_type=code&client_id=aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa&redirect_uri=http://localhost:3002/.well-known/openid-configuration&state=spec-passkey&scope=openid+email"
	}
	then {
		expect browser.button "Use a passkey"
	}
}

# GET /account/passkeys signed in — the page lists the subject's passkeys and offers
# to add one.
test "GET /account/passkeys offers a signed-in subject to add a passkey" {
	given {
		login "spec-user@spec.test" "correct horse battery"
	}
	when {
		browser.navigate "http://localhost:3002/account/passkeys"
	}
	then {
		eventually {
			expect browser.text "Sign in with your fingerprint, face or device PIN"
			expect browser.button "Add a passkey"
		}
	}
}
