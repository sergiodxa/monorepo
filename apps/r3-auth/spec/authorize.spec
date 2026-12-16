# get /authorize — the authorization endpoint. It validates an authorization request
# and either issues a code for someone already signed in (SSO) or renders the first
# step of the sign-in page.

# GET with a well-formed request naming a client that is not registered: the query
# passes schema validation (a version-4 UUID client_id, a valid redirect URI, a
# state), so the handler spends the per-IP authorize budget and looks the client
# up — and answers a 404 page saying the link does not work, beside the id it named. A
# parameterless `/authorize` redirects to itself instead (covered by home.spec's `/`).
# The client_id is a synthetic v4 UUID chosen to be unregistered; a repeating-digit
# placeholder collides with the demo clients dev databases tend to carry.
test "GET /authorize refuses an unregistered client with a 404" {
	when {
		let result = http.get "http://localhost:3002/authorize?response_type=code&client_id=9e6f5a4b-3c2d-4e1f-8a9b-7c6d5e4f3a2b&redirect_uri=https://client.example.com/callback&state=spec"
	}
	then {
		expect result.status 404
		expect html.heading result.text "This sign-in link does not work"
	}
}
