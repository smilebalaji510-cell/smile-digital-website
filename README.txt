CPS CLICKLAB — NETLIFY DEPLOYMENT WITH ADMIN AUTHENTICATION

1) Extract this ZIP.
2) In Netlify, create a new site by importing/uploading this project folder (not just index.html).
   The netlify/functions/admin-auth.mjs function must be deployed with the site.
3) In Netlify: Site configuration → Environment variables, add:
   ADMIN_PASSWORD = choose a strong private password
   SESSION_SECRET = a long random secret (at least 32 random characters)
4) Redeploy the site after adding the variables.
5) Open your public site URL and use the “Admin / Hack” button to log in.

IMPORTANT:
- Do not put your admin password or SESSION_SECRET in index.html or share them.
- Admin login is checked by a Netlify serverless function. The session cookie is HttpOnly,
  Secure, SameSite=Strict and expires after 8 hours.
- This protects the admin panel, but the CPS test itself is a client-side game. A visitor
  can still manipulate their own browser and local score; do not treat client-side CPS
  scores as verified competition results.
- If you open index.html directly from your computer (file://), server login will not work.
  Deploy the full project to Netlify for authentication.
