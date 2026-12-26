# Deploying Annaseva to Cloudflare Pages (free)

## One-time setup

### 1. Push to GitHub

You need the code in a GitHub repository. If you haven't done this yet:

```
git init
git add .
git commit -m "initial"
git remote add origin https://github.com/YOUR_USERNAME/annaseva.git
git push -u origin main
```

### 2. Create a Cloudflare Pages project

1. Go to dash.cloudflare.com and sign up (free, no card needed).
2. Click **Workers & Pages → Create → Pages → Connect to Git**.
3. Authorise Cloudflare to access your GitHub and select the `annaseva` repo.
4. Set the build settings:
   - **Framework preset:** None
   - **Build command:** `node node_modules/vite/bin/vite.js build`
   - **Build output directory:** `dist`
5. Click **Save and Deploy**. The first deploy takes about a minute.
6. You get a free URL like `annaseva.pages.dev`.

### 3. Add environment variables

After the first deploy, go to your Pages project → **Settings → Environment Variables → Production** and add:

| Variable | Value |
|---|---|
| `VITE_SUPABASE_URL` | `https://mglulklxhadpyfxcjywj.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | your publishable key from Supabase |
| `VITE_DEBUG` | `false` |

Then click **Save and deploy** to rebuild with the variables applied.

### 4. Update Supabase allowed URLs

In Supabase → **Authentication → URL Configuration**:
- **Site URL:** `https://annaseva.pages.dev` (or your custom domain)
- **Redirect URLs:** add `https://annaseva.pages.dev/**`

This lets the OTP sign-in work from the production domain.

### 5. Custom domain (optional)

In Cloudflare Pages → **Custom domains → Set up a custom domain**, enter your domain.
Cloudflare handles the DNS and free HTTPS certificate automatically.

---

## Redeploys

Every `git push` to `main` triggers an automatic redeploy. No manual steps needed.

## Local development

```
node node_modules/vite/bin/vite.js        # starts dev server on http://localhost:5173
```

`.env` controls local settings. `.env.production` is used only during builds.
