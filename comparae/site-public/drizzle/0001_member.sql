CREATE TABLE members (owner TEXT PRIMARY KEY, data TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 1);
--> statement-breakpoint
CREATE TABLE readings (id TEXT NOT NULL, at INTEGER NOT NULL, cents INTEGER NOT NULL, PRIMARY KEY (id,at));
