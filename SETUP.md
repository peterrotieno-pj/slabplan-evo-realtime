# Cloud sync setup (about 10 minutes)

Folder layout:
    sync-backend/
      wrangler.toml
      worker.js
      migrations/0001_create_projects_table.sql
      public/index.html        <- copy the app here

1. `npx wrangler d1 create slabplan-db`  -> copy the database_id into wrangler.toml
2. `npx wrangler d1 migrations apply slabplan-db --local`   (test)
   `npx wrangler d1 migrations apply slabplan-db --remote`  (live)
3. `npx wrangler dev`   -> open the app, press the "Sync" pill, Create new workspace
4. `npx wrangler deploy`
5. IMPORTANT: put Cloudflare Access (email codes) in front of the whole site. Anyone who has a
   workspace code can read and change the data, and it contains customer names and prices.
   Access covers the app and /api together because they share one address.
