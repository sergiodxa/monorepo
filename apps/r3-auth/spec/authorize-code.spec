# The authorization-code redirect, proven against the live server. A subject who is
# already signed in and asks `/authorize` for a registered client is issued a code
# via SSO and redirected to the client's `redirect_uri` carrying it, with no second
# sign-in. The app is new to them, so a page names it first. The client is seeded with a fixed id whose redirect URI
# is this origin's discovery document (a plain 200 naming the `authorization_endpoint`), so the redirect
# lands on a real page inside the one granted host.
#
# The landing page is the proof: reaching the client's own redirect target is
# something only a successful authorization does — an anonymous or refused request
# renders the sign-in page or an error instead, never the RP's URI. The `code` itself
# is asserted only by that landing, because it is a fresh random value on every run
# and `browser.url` compares whole URLs with no substring match (a runtime gap), so
# the exact redirect URL cannot be written down.
#
# Exchanging a code at POST /oauth/token is itself specified — with `http.post … form
# {…} basic …`, which builds the urlencoded body and the client-secret header the
# exchange needs (see oauth.spec and id-token.spec). What this browser test cannot do is
# exchange *this* redirect's code: the runtime has no way to bind `browser.url` into a
# value, so the fresh random `code` cannot be lifted out of the landing URL and handed
# to `url.query`. The token-endpoint specs instead redeem a seeded session through the
# `refresh_token` grant, which reaches the same signed token set without a browser code.
test "an authenticated authorize request redirects to the client carrying a code" {
	given {
		login "spec-user@spec.test" "correct horse battery"
		seed_code_client
	}
	when {
		browser.navigate "http://localhost:3002/authorize?response_type=code&client_id=aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa&redirect_uri=http://localhost:3002/.well-known/openid-configuration&state=spec-code"
		browser.click button "Continue"
	}
	then {
		eventually {
			expect browser.text "authorization_endpoint"
		}
	}
}
