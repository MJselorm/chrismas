# Christmas Wish Bridge

A community-powered Christmas charity platform built with Next.js, TypeScript, Tailwind CSS, Neon Postgres, Alembic, and Vercel Blob.

## Local setup

1. Install Node.js 22 or newer and Python 3.10 or newer.
2. Install JavaScript dependencies:

   ```powershell
   npm install
   ```

3. Create an isolated Python virtual environment and install the migration dependencies:

   ```powershell
   py -m venv .venv
   .\.venv\Scripts\python -m pip install -r requirements.txt
   ```

4. Copy `.env.example` to `.env.local` and add your Neon and Vercel Blob values. Use:
   - `DATABASE_URL`: Neon pooled URL for web requests.
   - `DATABASE_URL_UNPOOLED`: Neon direct URL for migrations.
   - `BLOB_READ_WRITE_TOKEN`: Vercel Blob token for image uploads.

   Keep real credentials out of Git.

   Uploaded images use public Blob URLs. Only upload images you have permission to share; do not upload private documents or sensitive recipient photos.

5. Apply the schema to your Neon database:

   ```powershell
   $env:DATABASE_URL_UNPOOLED = "your-direct-neon-connection-string"
   .\.venv\Scripts\alembic upgrade head
   ```

6. Start the app:

   ```powershell
   npm run dev
   ```

## Database migrations

Alembic revisions in `alembic/versions/` are the schema source of truth. Run `alembic upgrade head` before deploying schema-dependent application changes. Migration commands require `DATABASE_URL_UNPOOLED`; they reject pooled Neon hostnames. The app uses the pooled `DATABASE_URL` and never runs schema migrations at request time.

The initial migration creates the guest, wish, contribution, volunteer, and Christmas Memory Tree tables and seeds the featured wishes. The app database connection is server-only; do not expose either Neon URL to browser code.

## Vercel deployment

Import the repository into Vercel as a Next.js project. Set these environment variables in the Vercel project settings for the required deployment environments:

- `DATABASE_URL` — Neon pooled connection string for the application.
- `BLOB_READ_WRITE_TOKEN` — Vercel Blob read/write token for uploaded wish photos.

Run Alembic using `DATABASE_URL_UNPOOLED` before promoting a deployment that requires a new migration. Do not run migrations from every serverless function invocation or concurrently in the Next.js build. The Vercel region is set to `iad1` to keep function requests close to Neon `aws-us-east-1`; change both regions together if you choose a different database region.

The SQLite file in `data/` is local development data and is ignored by Git; it is not automatically copied to Neon. Apply the Alembic migration to a new Neon database to create the production schema.
