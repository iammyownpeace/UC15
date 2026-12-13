CREATE SCHEMA comparae;
CREATE ROLE comparae_member NOLOGIN;
REVOKE ALL ON SCHEMA comparae FROM PUBLIC;
GRANT USAGE ON SCHEMA comparae TO comparae_member;

CREATE TABLE comparae.users (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 email text UNIQUE NOT NULL,
 name text NOT NULL,
 password_hash text,
 google_sub text UNIQUE,
 verified boolean NOT NULL DEFAULT false,
 admin boolean NOT NULL DEFAULT false,
 recovery_hash text,
 theme text NOT NULL DEFAULT 'system' CHECK(theme IN ('light','dark','system')),
 mail boolean NOT NULL DEFAULT false,
 pro_interest_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE comparae.sessions (
 digest text PRIMARY KEY,
 user_id uuid NOT NULL REFERENCES comparae.users ON DELETE CASCADE,
 expires timestamptz NOT NULL
);
CREATE INDEX ON comparae.sessions (user_id);
CREATE TABLE comparae.codes (
 digest text PRIMARY KEY,
 kind text NOT NULL CHECK (kind IN ('verify','reset')),
 user_id uuid REFERENCES comparae.users ON DELETE CASCADE NOT NULL,
 expires timestamptz NOT NULL,
 UNIQUE(user_id,kind)
);

CREATE TABLE comparae.categories (
 id text PRIMARY KEY, name text NOT NULL, featured text NOT NULL
);
CREATE TABLE comparae.products (
 id text PRIMARY KEY,
 category_id text NOT NULL REFERENCES comparae.categories,
 name text NOT NULL,
 specifications text NOT NULL
);
CREATE TABLE comparae.stores (name text PRIMARY KEY);
CREATE TABLE comparae.offers (
 id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 product_id text NOT NULL REFERENCES comparae.products,
 store text NOT NULL REFERENCES comparae.stores,
 url text NOT NULL, monitored boolean NOT NULL,
 active boolean NOT NULL DEFAULT true,
 UNIQUE(product_id,url)
);
CREATE TABLE comparae.observations (
 offer_id integer REFERENCES comparae.offers,
 observed_at timestamptz NOT NULL,
 cents integer CHECK(cents>0),
 PRIMARY KEY (offer_id,observed_at)
);
CREATE INDEX ON comparae.observations (observed_at);
CREATE TABLE comparae.favorites (
 user_id uuid NOT NULL REFERENCES comparae.users ON DELETE CASCADE,
 product_id text NOT NULL REFERENCES comparae.products,
 saved_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,product_id)
);
CREATE TABLE comparae.alerts (
 user_id uuid NOT NULL REFERENCES comparae.users ON DELETE CASCADE,
 product_id text NOT NULL REFERENCES comparae.products,
 target integer NOT NULL CHECK(target>0),
 hit boolean NOT NULL DEFAULT false,
 PRIMARY KEY(user_id,product_id)
);
CREATE TABLE comparae.notifications (
 id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 user_id uuid NOT NULL REFERENCES comparae.users ON DELETE CASCADE,
 offer_id integer NOT NULL REFERENCES comparae.offers,
 observed_at timestamptz NOT NULL,
 cents integer NOT NULL,
 target integer NOT NULL,
 seen boolean NOT NULL DEFAULT false,
 mailed boolean NOT NULL DEFAULT false,
 UNIQUE(user_id,offer_id,observed_at)
);
CREATE TABLE comparae.searches (
 user_id uuid NOT NULL REFERENCES comparae.users ON DELETE CASCADE,
 term text NOT NULL, at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,term)
);

-- The server resolves the cookie before assuming this role, only for the current transaction.
CREATE FUNCTION comparae.owner_id() RETURNS uuid LANGUAGE sql STABLE
  AS $$ SELECT NULLIF(current_setting('comparae.user_id',true),'')::uuid $$;
ALTER TABLE comparae.users ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_profile ON comparae.users TO comparae_member USING (id=comparae.owner_id()) WITH CHECK(id=comparae.owner_id());
GRANT SELECT(id,email,name,verified,admin,theme,mail,pro_interest_at), UPDATE(name,theme,mail,pro_interest_at) ON comparae.users TO comparae_member;
ALTER TABLE comparae.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE comparae.codes ENABLE ROW LEVEL SECURITY;
DO $$
DECLARE t text;
BEGIN
 FOREACH t IN ARRAY ARRAY['favorites','alerts','notifications','searches'] LOOP
 EXECUTE format('ALTER TABLE comparae.%I ENABLE ROW LEVEL SECURITY',t);
 EXECUTE format('CREATE POLICY own_data ON comparae.%I TO comparae_member USING(user_id=comparae.owner_id()) WITH CHECK(user_id=comparae.owner_id())',t);
 END LOOP;
END $$;
GRANT SELECT,INSERT,UPDATE,DELETE ON comparae.favorites,comparae.alerts,comparae.searches TO comparae_member;
GRANT SELECT,UPDATE(seen) ON comparae.notifications TO comparae_member;
GRANT SELECT ON comparae.offers,comparae.products,comparae.stores,comparae.categories,comparae.observations TO comparae_member;
