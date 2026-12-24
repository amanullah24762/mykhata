# Supabase integration tests

The repository currently has no dedicated Supabase test project configured, so integration tests are not executed by `npm test`. Run them only against a disposable local Supabase project or dedicated test project, never production. Required coverage includes RLS ownership, cross-user balance access, atomic linked archives, retry idempotency, transfer atomicity, concurrent expense protection, and balance preservation. Configure the project URL/key and execute the integration test command after adding fixtures for two test users.
