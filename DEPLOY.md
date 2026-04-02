# FI# Identifier System — Deployment Guide

This app uses **Supabase** (free database + login) and **Netlify** (free hosting).
No server to maintain. No IT ticket required. Takes about 20 minutes start to finish.

---

## Step 1 — Create your Supabase project (the database)

1. Go to **https://supabase.com** and click "Start your project"
2. Sign up with your GitHub account or email
3. Click **"New project"**
   - Name it: `fi-identifier-system`
   - Set a strong database password (save it somewhere)
   - Region: **US East (N. Virginia)** — closest to FIU
4. Wait ~2 minutes for it to spin up

---

## Step 2 — Create the database tables

1. In your Supabase project, click **"SQL Editor"** in the left sidebar
2. Click **"New query"**
3. Paste in the following SQL and click **Run**:

```sql
-- Prefixes table (stores FI, FISP, etc. and their current counters)
create table prefixes (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  counter bigint not null default 1,
  digits int not null default 8,
  created_at timestamptz default now()
);

-- Identifiers table (every generated or imported FI#)
create table identifiers (
  identifier text primary key,
  prefix text not null references prefixes(name),
  status text not null check (status in ('locked', 'imported')),
  reserved_by text,
  created_at timestamptz default now()
);

-- Seed the two starting prefixes
insert into prefixes (name, counter, digits) values
  ('FI',   26000001, 8),
  ('FISP', 26000001, 6);

-- Row-level security: only logged-in users can read/write
alter table prefixes enable row level security;
alter table identifiers enable row level security;

create policy "authenticated users can read prefixes"
  on prefixes for select to authenticated using (true);

create policy "authenticated users can insert/update prefixes"
  on prefixes for all to authenticated using (true) with check (true);

create policy "authenticated users can read identifiers"
  on identifiers for select to authenticated using (true);

create policy "authenticated users can insert identifiers"
  on identifiers for insert to authenticated with check (true);
```

4. You should see "Success. No rows returned." — that means it worked.

---

## Step 3 — Create user accounts (for you and your colleagues)

1. In Supabase, click **"Authentication"** in the left sidebar
2. Click **"Add user"** → **"Create new user"**
3. Enter each person's email and a temporary password
   - Repeat for all 3 users
4. Each person can change their password after logging in
   (or you can set up a password reset email flow later)

---

## Step 4 — Get your API credentials

1. In Supabase, click **"Project Settings"** (gear icon, bottom left)
2. Click **"API"**
3. You'll need two things — copy them somewhere:
   - **Project URL** — looks like `https://abcdefgh.supabase.co`
   - **anon public key** — a long string starting with `eyJ...`

---

## Step 5 — Deploy to Netlify

1. Go to **https://netlify.com** and sign up (free)
2. Click **"Add new site"** → **"Deploy manually"**
   - Or connect your GitHub if you put the code there (recommended for updates)
3. If deploying manually:
   - Build the app first on your computer (see "Building locally" below)
   - Drag the `build/` folder onto the Netlify deploy page
4. If using GitHub:
   - Push this folder to a GitHub repo
   - In Netlify: "Import from Git" → select the repo
   - Build command: `npm run build`
   - Publish directory: `build`

---

## Step 6 — Set environment variables in Netlify

1. In Netlify, go to your site → **"Site configuration"** → **"Environment variables"**
2. Add these two variables:
   - Key: `REACT_APP_SUPABASE_URL` → Value: your Project URL from Step 4
   - Key: `REACT_APP_SUPABASE_ANON_KEY` → Value: your anon key from Step 4
3. Click **"Save"**
4. Go to **"Deploys"** and click **"Trigger deploy"** → **"Deploy site"**

Your app is now live at a URL like `https://cheerful-mochi-abc123.netlify.app`
You can set a custom domain in Netlify settings if you want something cleaner.

---

## Building locally (if not using GitHub)

You'll need Node.js installed (https://nodejs.org — download the LTS version).

```bash
# In the fi-identifier-system folder:
cp .env.example .env.local
# Edit .env.local and fill in your Supabase URL and key

npm install
npm run build
# This creates a "build/" folder — upload that to Netlify
```

---

## Importing your existing FI#s

Once the app is live:
1. Export your existing FI#s from your old repository as a CSV or text file
2. Log into the app
3. Go to the **"Import existing"** tab
4. Upload the file or paste the identifiers
5. The system will mark them all as "imported" and advance the sequence
   counters so they'll never be reused — safe to re-import if you run it twice

---

## Questions / troubleshooting

- **Login not working**: Double-check the email/password in Supabase Authentication
- **"Failed to fetch" error**: Your environment variables aren't set correctly in Netlify
- **Identifiers not saving**: Check that you ran the full SQL in Step 2
- **Want to add more users**: Go to Supabase → Authentication → Add user

---

## What's free and what's not

| Service | Free tier | Your usage |
|---------|-----------|------------|
| Supabase | 500MB database, unlimited API calls | You'll use < 1MB |
| Netlify | 100GB bandwidth/month, unlimited sites | You'll use < 1MB |

Both are free indefinitely at your scale (3 users, small dataset).
