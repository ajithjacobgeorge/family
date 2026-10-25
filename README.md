# 🌳 Family Heritage Portal

A modern, cross-platform family management app built with **React + TypeScript + Vite**. Manage your family tree, directory, history chronicles, and sub-family branches — all stored locally in your browser with zero server setup required.

---

## ✨ Features at a Glance

| Feature | Description |
|---|---|
| **Family Tree Canvas** | Free-form pan & zoom canvas (D3.js) with branch colour coding |
| **Disconnected Sub-trees** | Independent branches that don't need to link to the main tree |
| **Member Directory** | Searchable, filterable rolodex with CSV export |
| **Heritage Chronicles** | Global and per-branch history timeline |
| **Relationship Wizard** | Add parent/child/spouse/sibling links when creating members |
| **Privacy Tiers** | Viewer passcode hides all PII; Admin PIN unlocks full edit access |
| **Kinship Finder** | BFS algorithm calculates the shortest connection between any two members |
| **Data Backup / Restore** | Export full JSON backup; import to restore or migrate |
| **Offline-first** | All data stored in IndexedDB — works without internet |
| **PWA Ready** | Installable on Android (Chrome) and iOS (Safari Add to Home Screen) |

---

## 🚀 Running Locally

### Prerequisites

- **Node.js** v18 or later — [download here](https://nodejs.org/)
- **npm** v9 or later (bundled with Node.js)
- A modern browser: Chrome, Safari, Firefox, or Edge

### Steps

```bash
# 1. Clone the repository (or download the source)
git clone https://github.com/your-username/family-heritage-portal.git
cd family-heritage-portal

# 2. Install dependencies
npm install

# 3. Start the development server
npm run dev
```

The app will be available at **http://localhost:5173**

> **First launch**: You will be guided through a 3-step setup wizard to:
> 1. Name your family and create the first branch
> 2. Set the **Family View Passcode** (shared with all members for read-only access)
> 3. Set the **Admin PIN** (kept private — unlocks full edit capabilities)

### Other Dev Commands

```bash
# Start dev server accessible on your local network (for testing on phone)
npm run dev -- --host

# Type-check the project
npx tsc --noEmit

# Lint the project
npx oxlint .
```

---

## 🏗️ Building for Production

```bash
# Build the optimised production bundle
npm run build

# Preview the production build locally before deploying
npm run preview
```

The built files will be output to the `dist/` folder. This folder is what you upload or deploy.

---

## 🌐 Deployment Guide

Since this is a fully client-side app (no backend server), it can be hosted on any static file hosting service for free.

---

### Option 1 — Netlify (Recommended, Free)

1. Go to [netlify.com](https://netlify.com) and create a free account.
2. Click **"Add new site" → "Import an existing project"**.
3. Connect your GitHub/GitLab repository, or drag-and-drop your `dist/` folder.
4. Set the build settings:
   - **Build command**: `npm run build`
   - **Publish directory**: `dist`
5. Click **Deploy**.

For SPA routing, create a file `public/_redirects` with:
```
/*  /index.html  200
```

---

### Option 2 — Vercel (Free)

```bash
# Install Vercel CLI
npm install -g vercel

# Deploy from the project root
vercel

# Follow the prompts — it auto-detects Vite
# For subsequent deploys:
vercel --prod
```

Or connect your GitHub repo at [vercel.com](https://vercel.com) for automatic deployments on every push.

Add a `vercel.json` in the project root for SPA routing:
```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

---

### Option 3 — GitHub Pages (Free)

1. Install the GitHub Pages deploy plugin:
   ```bash
   npm install --save-dev gh-pages
   ```

2. Add to `package.json`:
   ```json
   "scripts": {
     "deploy": "gh-pages -d dist"
   }
   ```

3. In `vite.config.ts`, set the base path to your repo name:
   ```ts
   export default defineConfig({
     base: '/your-repo-name/',
     // ...
   })
   ```

4. Build and deploy:
   ```bash
   npm run build
   npm run deploy
   ```

5. In your GitHub repo settings → Pages, set the source to the `gh-pages` branch.

---

### Option 4 — Firebase Hosting (Free tier)

```bash
# Install Firebase CLI
npm install -g firebase-tools

# Login
firebase login

# Initialise (choose "Hosting", set public dir to "dist", single-page app: Yes)
firebase init

# Build and deploy
npm run build
firebase deploy
```

---

### Option 5 — Self-hosted / NAS / Raspberry Pi

```bash
# Build the project
npm run build

# Copy the dist/ folder to your web server document root
# e.g., for nginx on a Raspberry Pi:
sudo cp -r dist/* /var/www/html/family/

# Nginx site config (/etc/nginx/sites-available/family)
# server {
#   listen 80;
#   root /var/www/html/family;
#   index index.html;
#   location / { try_files $uri $uri/ /index.html; }
# }
```

---

### Option 6 — Android / iPhone as an App (PWA)

No app store needed! After the app is deployed to any URL:

**On Android (Chrome):**
1. Open the deployed URL in Chrome.
2. Tap the **⋮ menu → "Add to Home Screen"**.
3. The app installs like a native app.

**On iPhone / iPad (Safari):**
1. Open the deployed URL in Safari.
2. Tap the **Share button → "Add to Home Screen"**.
3. The app icon appears on your home screen.

---

## 🎨 Customising for Another Family

To reuse this app for a completely different family (e.g., for a second installation or a friend's family), follow these steps:

### Quick Reset (Same Device)

If you want to start fresh on the same device/browser:
1. Open **Settings** in the app.
2. Go to your browser's developer tools → **Application → IndexedDB → FamilyHeritageDB** → right-click → **Delete database**.
3. Reload the page — the setup wizard will appear again.

---

### Full Customisation (New Deployment)

#### 1. Rename the App

Edit `index.html` to change the browser tab title and meta description:
```html
<!-- index.html -->
<title>The Smith Family Heritage Portal</title>
<meta name="description" content="Smith Family tree, directory and history." />
```

#### 2. Change the App Name in Code

The family name is set during the setup wizard and stored in IndexedDB. However, you can also set a default:

```ts
// src/components/SetupWizard.tsx
const [familyName, setFamilyName] = useState('The Smith Family');  // change default
const [firstBranch, setFirstBranch] = useState('Main Lineage');
```

#### 3. Change the Colour Palette

All design tokens live in one place — `src/index.css`:

```css
:root {
  /* Swap the amber/gold accent for a different colour scheme */
  --clr-accent-1:  #4a90d9;   /* Blue accent */
  --clr-accent-2:  #2c6fad;
  --clr-accent-3:  #7ab8f5;
  --clr-accent-grd: linear-gradient(135deg, #4a90d9 0%, #2c6fad 100%);

  /* Dark background — swap for a lighter theme */
  --clr-bg:    #f5f5f0;
  --clr-bg-2:  #ffffff;
  --clr-bg-3:  #f0ede8;
  --txt-primary:  #1a1a1a;
}
```

#### 4. Change Branch Colours

```ts
// src/utils.ts
export const BRANCH_COLORS = [
  '#4a90d9', '#27ae60', '#e74c3c', '#9b59b6',   // replace with your preferred palette
  '#f39c12', '#1abc9c', '#e67e22', '#2c3e50',
];
```

#### 5. Pre-seed Default Branches

You can pre-create branches for a known family structure by editing the setup wizard:

```tsx
// src/components/SetupWizard.tsx  — inside handleFinish()
const branches: Branch[] = [
  { id: newId(), name: 'Main Lineage',       colorCode: BRANCH_COLORS[0], createdAt: now() },
  { id: newId(), name: 'USA Branch',         colorCode: BRANCH_COLORS[1], createdAt: now() },
  { id: newId(), name: 'UK Branch',          colorCode: BRANCH_COLORS[2], createdAt: now() },
];
for (const branch of branches) {
  await saveBranch(branch, dispatch);
}
```

#### 6. Export from One Family, Import to Another

1. In the **Settings** page of the source family app, click **"Export Backup (JSON)"**.
2. Open the new family's app instance (or clear the DB as described above).
3. Complete the new family's setup wizard.
4. In **Settings → Data Management**, click **"Import / Restore"** and select the exported JSON.

---

## 📁 Project Structure

```
src/
├── components/
│   ├── SetupWizard.tsx       # First-launch 3-step wizard
│   ├── LoginScreen.tsx       # Viewer / Admin login
│   ├── Sidebar.tsx           # Navigation sidebar
│   ├── MemberForm.tsx        # Add / Edit member + relationship wizard
│   ├── RelationshipForm.tsx  # Link two existing members
│   └── ProfileDrawer.tsx     # Member detail side panel
├── pages/
│   ├── TreePage.tsx          # D3 pan/zoom family tree canvas
│   ├── DirectoryPage.tsx     # Searchable member directory
│   ├── HistoryPage.tsx       # Heritage timeline chronicles
│   ├── BranchesPage.tsx      # Branch management
│   └── SettingsPage.tsx      # Settings, kinship finder, backup
├── App.tsx                   # Root shell & routing
├── store.tsx                 # Global state (Context + useReducer)
├── db.ts                     # IndexedDB schema (Dexie.js)
├── types.ts                  # TypeScript interfaces
├── utils.ts                  # Helpers: export, kinship BFS, hashing
└── index.css                 # Complete design system (CSS variables)
```

---

## 🔐 Security Notes

- **Passcodes are hashed** using a lightweight XOR+Base64 scheme before being stored locally. This is suitable for a trusted-family local app but is **not** cryptographically secure for a public server environment.
- For a production deployment with multiple untrusted users, replace the PIN check with a proper authentication system (e.g., Firebase Auth, Supabase Auth).
- **PII data** (email, phone) is never exposed in the Viewer passcode session — it is filtered purely on the client based on `authLevel`.

---

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| React 18 + TypeScript | UI framework |
| Vite | Build tool & dev server |
| D3.js | Tree/canvas visualisation |
| Dexie.js | IndexedDB wrapper for offline persistence |
| Lucide React | Icon library |
| Google Fonts (Playfair Display + Inter) | Typography |

---

## 📋 Expanding Oxlint Configuration

For stricter linting in a production codebase, install `oxlint-tsgolint` and edit `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.
