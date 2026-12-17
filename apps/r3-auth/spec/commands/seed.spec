# The state this suite cannot create through the app's own surface, seeded with the `db` capability against the local Miniflare D1 file (DATABASE_URL).
# Every one is idempotent so the suite can run repeatedly against the same database.

# The two accounts `login` signs in as, with a proved address and the password
# "correct horse battery". An account already there keeps its row and its password.
command seed_accounts() {
	db.query "INSERT OR IGNORE INTO subjects (id, created_at, updated_at, email_verified_at, display_name, avatar, role, username, email_address) VALUES ('11111111-1111-4111-8111-111111111111', 1786300000000, 1786300000000, 1786300000000, 'Spec User', 'https://example.test/avatar.png', 'user', 'spec-user@spec.test', 'spec-user@spec.test'), ('22222222-2222-4222-8222-222222222222', 1786300000000, 1786300000000, 1786300000000, 'Spec Admin', 'https://example.test/avatar.png', 'user', 'spec-admin@spec.test', 'spec-admin@spec.test')"
	db.query "INSERT OR IGNORE INTO credentials (id, created_at, updated_at, verified_at, subject_id, password_hash) SELECT id, created_at, updated_at, created_at, id, '$scrypt$ln=15,r=8,p=3$W1Ri5ihWVqnVDCrK3aRMYw$fS2fYpgxlKP4eolvJVB5tvbKl9wBIYqKiFxeaFadp8w' FROM subjects WHERE email_address IN ('spec-user@spec.test', 'spec-admin@spec.test')"
}

# Promote the fixed admin account to the `admin` role. A new account is always a
# `user`, and nothing in any flow sets `admin`, so the admin area needs one
# SQL flip. `requireSubject` re-reads the subject row on every request, so a browser
# already signed in as this account becomes an admin on its next navigation — call
# this in `given` after `login "spec-admin@spec.test" …`. The email is the literal
# the admin tests sign in as. The admin area also needs the second step, which no spec can
# pass without an authenticator app, so its sessions are marked as having passed it; v1 SQL has no interpolation, so it is written inline.
command seed_admin() {
	db.query "UPDATE subjects SET role = 'admin' WHERE email_address = 'spec-admin@spec.test'"
	db.query "UPDATE sessions SET second_factor_at = created_at WHERE subject_id IN (SELECT id FROM subjects WHERE email_address = 'spec-admin@spec.test')"
}

# Register a relying party with a fixed client id and a redirect URI on this same
# origin, so a signed-in `/authorize` can complete an SSO redirect that lands on a
# real 200 page (the discovery document) inside the one granted host. `redirect_uri` is
# unique in the schema, so the fixed row is deleted first and re-inserted, which also
# clears any client a previous create-client run left on that URI; the delete
# cascades to its grants and sessions. `created_at`/`updated_at` are the epoch-ms
# integers the schema requires.
# Nobody has opened it yet, whatever an earlier test did, so the first visit asks to continue.
command seed_code_client() {
	db.query "DELETE FROM clients WHERE id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' OR redirect_uri = 'http://localhost:3002/.well-known/openid-configuration'"
	db.query "INSERT INTO clients (id, created_at, updated_at, name, secret, redirect_uri, logout_uri) VALUES ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 1786300000000, 1786300000000, 'Spec Code Client', 'spec-secret', 'http://localhost:3002/.well-known/openid-configuration', 'http://localhost:3002/.well-known/openid-configuration')"
	db.query "INSERT OR REPLACE INTO client_secrets (id, created_at, updated_at, client_id, name, secret) SELECT id, created_at, updated_at, id, 'Default', secret FROM clients WHERE id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'"
	db.query "DELETE FROM grants WHERE client_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'"
}

# A second relying party, registered beside `seed_code_client`'s, that holds no token of
# its own: the client a spec authenticates as to show a machine endpoint refusing to
# answer about tokens or subjects that belong to somebody else. Deleted and re-inserted
# by fixed id so the suite stays repeatable; its redirect URI is distinct because the
# column is unique.
command seed_other_client() {
	db.query "DELETE FROM clients WHERE id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'"
	db.query "INSERT INTO clients (id, created_at, updated_at, name, secret, redirect_uri, logout_uri) VALUES ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 1786300000000, 1786300000000, 'Spec Other Client', 'other-secret', 'http://localhost:3002/.well-known/openid-configuration?other', 'http://localhost:3002/.well-known/openid-configuration?other')"
	db.query "INSERT OR REPLACE INTO client_secrets (id, created_at, updated_at, client_id, name, secret) SELECT id, created_at, updated_at, id, 'Default', secret FROM clients WHERE id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'"
}

# A subject and one of its live sessions, so the machine endpoints have real state to
# act on. The session stores only the SHA-256 hash of its refresh token, so seeding the
# hash of `spec-refresh-token-cccccccccccccccccccccccc` lets a spec present that token to
# POST /oauth/token and redeem the `refresh_token` grant — as the seeded
# client, with its secret — for a genuine access token and a signed id_token, without the
# browser code-extraction the runtime cannot express (see authorize-code.spec). The
# same subject row is what GET /api/subjects/:id and GET /userinfo answer with.
#
# Idempotent by fixed ids: the session is deleted first (it references the subject, so
# it must go before the subject row it points at), then the subject, then both are
# re-inserted. `expires_at` is a far-future epoch-ms so the session never reads as
# expired, and `created_at`/`updated_at` are the epoch-ms integers the schema requires.
# The session's `client_id` is the same fixed client `seed_code_client` registers, so a
# `given` must call that first.
command seed_refresh_session() {
	db.query "DELETE FROM sessions WHERE id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'"
	db.query "DELETE FROM subjects WHERE id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'"
	db.query "INSERT INTO subjects (id, created_at, updated_at, email_verified_at, display_name, avatar, role, username, email_address) VALUES ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 1786300000000, 1786300000000, 1786300000000, 'Spec Refresh User', 'https://example.test/avatar.png', 'user', 'spec-refresh', 'spec-refresh@spec.test')"
	db.query "INSERT INTO sessions (id, created_at, updated_at, expires_at, subject_id, client_id, user_agent, ip_address, refresh_token_hash) VALUES ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 1786300000000, 1786300000000, 4102444800000, 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', NULL, NULL, '771fb10dd37d8afd5081f5663748256281f0d13475cd7c982e77d0fec26c002e')"
}

# The seeded subject's consent for the seeded client, the row every real authorization
# records and the one GET /api/subjects/:id requires before it answers that client about
# that subject. Deleted and re-inserted by fixed id; `seed_code_client` and
# `seed_refresh_session` both delete rows it references, so a `given` calls it after them.
command seed_subject_grant() {
	db.query "DELETE FROM grants WHERE id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'"
	db.query "INSERT INTO grants (id, created_at, updated_at, subject_id, client_id) VALUES ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 1786300000000, 1786300000000, 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')"
}
