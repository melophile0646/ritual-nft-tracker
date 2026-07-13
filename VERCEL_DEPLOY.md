# 🚀 Deploying the Ritual NFT Tracker to Vercel

This guide provides step-by-step instructions on how to deploy this project to your own Vercel account. 

---

## 🛠️ Option 1: Deploy with GitHub (Recommended & Easiest)
This method automatically redeploys your site every time you push code changes to GitHub.

### Step 1: Create a GitHub Repository
1. Go to [github.com](https://github.com) and create a new public or private repository.
2. Open your terminal inside this project directory (`ritual-nft-tracker`) and run the following commands to link it to your GitHub:
   ```bash
   git init
   git add .
   git commit -m "initial commit"
   git branch -M main
   git remote add origin YOUR_GITHUB_REPO_URL
   git push -u origin main
   ```

### Step 2: Import Project to Vercel
1. Go to the [Vercel Dashboard](https://vercel.com/dashboard) and sign in.
2. Click **Add New** > **Project**.
3. Under "Import Git Repository", find your newly created repository and click **Import**.
4. In the configuration window:
   * **Framework Preset:** Select `Vite` (Vercel usually auto-detects this).
   * **Root Directory:** Keep it as `./` (default).
   * **Build and Output Settings:** Keep the defaults (`npm run build` and `dist`).
5. Click **Deploy**! 

---

## 💻 Option 2: Deploy with Vercel CLI (Quick Command Line)
Use this option if you want to deploy directly from your local terminal without pushing to GitHub.

### Step 1: Install Vercel CLI
If you don't have the Vercel CLI installed globally, run:
```bash
npm install -g vercel
```

### Step 2: Log In & Initialize Deployment
Navigate to the project root directory in your terminal and run:
```bash
vercel
```
You will be prompted with a series of quick setup questions:
1. **Set up and deploy?** Yes (`y`).
2. **Which scope?** (Select your personal account).
3. **Link to existing project?** No (`n`).
4. **What's your project's name?** `ritual-nft-tracker` (or press Enter for default).
5. **In which directory is your code located?** `./` (default).
6. **Want to modify build/output settings?** No (`n`).

Vercel will upload your files and generate a **Development Preview URL**.

### Step 3: Deploy to Production
To make your deployment production-ready and map it to your main domain name, run:
```bash
vercel --prod
```

---

## ⚙️ Project Settings Reference
If Vercel asks you to input build parameters, use the following:

| Setting | Value |
| :--- | :--- |
| **Framework Preset** | `Vite` |
| **Build Command** | `npm run build` |
| **Output Directory** | `dist` |
| **Install Command** | `npm install` |
