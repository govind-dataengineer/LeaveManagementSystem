# Deployment Guide - Leave Management System

## Overview
This guide covers deploying the Leave Management System to the cloud using:
- **Frontend**: Vercel (React SPA)
- **Backend**: Render.com (Node.js API)

## Prerequisites
- GitHub account with the repository pushed
- Vercel account (free at vercel.com)
- Render account (free at render.com)
- Generated JWT_SECRET

## Part 1: Deploy Frontend to Vercel

### Step 1: Connect Repository to Vercel
1. Go to [vercel.com](https://vercel.com) and sign in
2. Click "Add New..." → "Project"
3. Select your GitHub repository `LeaveManagementSystem`
4. Select the framework: **Next.js** (it will auto-detect, but select "Other" and then configure)
5. Actually, select "Create React App" as framework preset

### Step 2: Configure Build Settings
In Vercel project settings:
- **Root Directory**: `frontend`
- **Build Command**: `npm run build`
- **Output Directory**: `build`
- **Install Command**: `npm install`

### Step 3: Set Environment Variables
In Vercel dashboard → Settings → Environment Variables:

Add this variable:
```
REACT_APP_API_URL = https://your-backend-url.onrender.com/api
```
(Update the URL after your backend is deployed)

### Step 4: Deploy
Click "Deploy" button. Vercel will:
1. Build your React app from `/frontend`
2. Deploy to edge network
3. Give you a live URL like `https://leave-management-xxxx.vercel.app`

---

## Part 2: Deploy Backend to Render

### Step 1: Create a Web Service on Render
1. Go to [render.com](https://render.com) and sign in
2. Click "New+" → "Web Service"
3. Connect your GitHub repository
4. Select the repository and click "Connect"

### Step 2: Configure Web Service
Fill in the following settings:

| Setting | Value |
|---------|-------|
| **Name** | `leave-management-api` |
| **Environment** | `Node` |
| **Region** | Choose closest to you |
| **Branch** | `main` |
| **Build Command** | `cd backend && npm install && npm run init-db && npm run seed-db` |
| **Start Command** | `cd backend && npm start` |

### Step 3: Add Environment Variables
In Render dashboard → Environment:

```
NODE_ENV=production
JWT_SECRET=<GENERATE_A_RANDOM_SECRET>
CORS_ORIGIN=https://your-frontend-url.vercel.app
PORT=5000
```

**To generate JWT_SECRET**, run in terminal:
```bash
openssl rand -base64 32
```

### Step 4: Deploy
Click "Create Web Service". Render will:
1. Clone your repo
2. Run build command
3. Start the Node.js server
4. Assign a URL like `https://leave-management-api.onrender.com`

---

## Part 3: Connect Frontend to Backend

### Step 1: Update Frontend Environment Variable
After your backend is deployed at `https://leave-management-api.onrender.com`:

1. Go to Vercel dashboard → Your project → Settings → Environment Variables
2. Update: `REACT_APP_API_URL=https://leave-management-api.onrender.com/api`
3. Redeploy by pushing a commit or manually triggering deployment

### Step 2: Test the Connection
1. Visit your frontend URL
2. Login with test credentials:
   - Username: `admin`
   - Password: `admin123`
3. If dashboard loads, backend connection is working ✅

---

## Part 4: IMPORTANT - Production Database Setup

⚠️ **Current Setup Issue**: SQLite database is stored locally and won't persist on Render.

### Option A: Use Render PostgreSQL (Recommended)
1. In Render dashboard, create a Postgres database
2. Copy the connection string
3. Update backend `.env`:
   ```
   DATABASE_URL=<connection-string>
   ```
4. Redeploy backend

### Option B: Keep SQLite (Limited)
- Database will reset when container restarts
- Good for testing only
- Not recommended for production

---

## Deployment Checklist

### Before Deploying:
- [ ] Generate secure JWT_SECRET
- [ ] Update `.env.example` files (already done)
- [ ] Pushed all code to GitHub
- [ ] `vercel.json` created in `/frontend`
- [ ] `Procfile` created in `/backend`

### Frontend Deployment:
- [ ] Vercel project created
- [ ] Build settings configured correctly
- [ ] Environment variables set
- [ ] Frontend deployed successfully
- [ ] Note the URL: `https://your-frontend.vercel.app`

### Backend Deployment:
- [ ] Render web service created
- [ ] Build & start commands configured
- [ ] Environment variables set (including CORS_ORIGIN with frontend URL)
- [ ] Backend deployed successfully
- [ ] Note the URL: `https://your-backend.onrender.com`

### Post-Deployment:
- [ ] Update REACT_APP_API_URL in Vercel with backend URL
- [ ] Redeploy frontend
- [ ] Test login on deployed site
- [ ] Test leave application creation
- [ ] Verify database creation

---

## Troubleshooting

### 404 Error on Frontend
- Check `vercel.json` rewrites are configured
- Ensure React Router paths are set correctly

### Backend Not Responding
- Check logs in Render dashboard
- Verify JWT_SECRET is set
- Verify CORS_ORIGIN matches frontend URL

### Database Not Found
- Check if `init-db` command ran in Render build
- Consider migrating to PostgreSQL

### Login Fails with "Unauthorized"
- Check JWT_SECRET is the same on all backend instances
- Verify frontend is sending Authorization header

---

## Monitoring & Maintenance

### View Logs
- **Vercel**: Settings → Deployments → View logs
- **Render**: Dashboard → Service → Logs

### Monitor Performance
- **Vercel**: Analytics tab shows requests, errors
- **Render**: Metrics tab shows CPU, memory, bandwidth

### Update Code
- Push to `main` branch on GitHub
- Vercel & Render auto-deploy (can disable if needed)

---

## Scaling Up (Future)

Once production-ready:
1. Migrate database to PostgreSQL managed service
2. Add caching layer (Redis)
3. Configure auto-scaling on Render
4. Add CDN caching on Vercel
5. Setup monitoring/alerting (Datadog, NewRelic)
6. Enable SSL certificates (auto with Vercel & Render)

---

## Cost Estimates (Monthly)

| Service | Free Tier | Costs |
|---------|-----------|-------|
| Vercel | ✅ Included | ~$20/month for pro features |
| Render | ✅ 750 hours | ~$15-50/month after free tier |
| PostgreSQL (Render) | ❌ | ~$15/month minimum |

**Recommended**: Start free, upgrade as you grow.

---

## Next Steps

1. **Generate JWT_SECRET**:
   ```bash
   openssl rand -base64 32
   ```

2. **Deploy Frontend to Vercel** (5 min)

3. **Deploy Backend to Render** (10 min)

4. **Connect them** (2 min)

5. **Test** (5 min)

**Total time: ~30 minutes** ✅

---

## Support

For issues:
1. Check Render/Vercel logs
2. Review `docs/DEPLOYMENT_GUIDE.md` (original guide)
3. Test locally first (`npm run dev`)
4. Check SQL/API documentation in `docs/`

