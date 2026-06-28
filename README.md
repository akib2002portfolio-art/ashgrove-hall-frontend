# Ashgrove Hall — Frontend

Static HTML/JS frontend. No build step required. Works with the `hall-backend` API.

Live Demo: https://ashgrove-hall-frontend.vercel.app/

---

## File Structure

```
hall-frontend/
├── index.html       ← main app (admin + student views, all wired to API)
├── login.html       ← login page (JWT auth)
├── js/
│   └── api.js       ← API client (token storage, auto-refresh, all endpoints)
├── vercel.json      ← Vercel deploy config
└── .gitignore
```

---

## Before You Upload

Open `js/api.js` and update the production URL on **line 6**:

```js
// Change this:
: 'https://YOUR-RAILWAY-APP.up.railway.app/api';

// To your actual Railway URL, e.g.:
: 'https://hall-management-api.up.railway.app/api';
```

---

## Step-by-Step: GitHub + Vercel Deploy

### Step 1 — Create the GitHub repo

```bash
cd hall-frontend
git init
git add .
git commit -m "feat: initial frontend — wired to backend API"
```

Go to https://github.com/new and create a new repo called `ashgrove-hall-frontend`
(keep it Public or Private, your choice — Vercel works with both).

```bash
git remote add origin https://github.com/YOUR_USERNAME/ashgrove-hall-frontend.git
git branch -M main
git push -u origin main
```

---

### Step 2 — Deploy to Vercel (free)

**Option A — Vercel dashboard (easiest)**

1. Go to https://vercel.com → Log in with GitHub
2. Click **Add New → Project**
3. Import `ashgrove-hall-frontend`
4. Framework Preset: **Other**
5. Root Directory: leave as `/`
6. Click **Deploy**

Done. Vercel gives you a URL like `https://ashgrove-hall-frontend.vercel.app`

**Option B — Vercel CLI**

```bash
npm i -g vercel
vercel login
vercel --prod
```

---

### Step 3 — Update CORS on the backend

In Railway, add/update this environment variable on your API service:

```
FRONTEND_URL=https://ashgrove-hall-frontend.vercel.app
```

(Use your actual Vercel URL.)

Then redeploy the backend — Railway does this automatically when you save env vars.

---

### Step 4 — Test it end-to-end

1. Open your Vercel URL — you'll land on `login.html`
2. Sign in with `admin@ashgrove.edu / admin123`
3. Dashboard loads live data from Railway
4. Sign out → sign in as `mehrin@ashgrove.edu / student123` → student view

---

## Auto-deploy on push

Both repos are now set up for continuous deployment:

| Repo | Platform | Trigger |
|------|----------|---------|
| `ashgrove-hall-frontend` | Vercel | Every push to `main` |
| `ashgrove-hall-api`      | Railway (via GitHub Actions) | Every push to `main` |

Push a change, both update automatically.

---

## Local dev

Just open `login.html` in a browser — no server needed for the frontend.
Make sure the backend is running on `http://localhost:3000`.

```bash
# Backend (from hall-backend/)
npm run dev

# Frontend — just open the file
open login.html
# or serve it:
npx serve .
```
