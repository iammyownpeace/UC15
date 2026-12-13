CREATE TABLE IF NOT EXISTS partner_clicks (advertiser TEXT NOT NULL, day TEXT NOT NULL, clicks INTEGER NOT NULL, PRIMARY KEY (advertiser,day));
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS partner_sales (advertiser TEXT NOT NULL, transaction_id TEXT NOT NULL, commission INTEGER NOT NULL, PRIMARY KEY (advertiser,transaction_id));
