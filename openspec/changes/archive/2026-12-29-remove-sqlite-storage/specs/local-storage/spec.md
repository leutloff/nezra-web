# Spec Delta

## REMOVED Requirements

### Requirement: Database created on first use

**Reason**: The app stores its data in Supabase, so it no longer creates or
opens a local database file.

**Migration**: Follow the README to connect the app to Supabase. Unset
`NEZRA_DB_PATH` and delete the `data/` folder. Local industries are test data
and are not moved.

### Requirement: Database file kept out of version control

**Reason**: The app no longer writes a database file, so there is nothing to
ignore.

**Migration**: Delete a leftover `data/` folder. Git lists its files as
untracked once the ignore rules are gone.

### Requirement: Automatic schema migrations

**Reason**: The schema lives in Supabase. The app no longer migrates a database
when it opens one.

**Migration**: Use the versioned Supabase migrations in the repository,
introduced with NZR-16.

### Requirement: Data survives refresh and restart

**Reason**: This requirement describes persistence through a local database
file, which no longer exists.

**Migration**: Supabase keeps the data across refreshes and restarts. The specs
of the capabilities that store data there cover it.
