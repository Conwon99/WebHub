# Authentication Configuration Fix

## Issue
The verification links were redirecting to `localhost` instead of the production domain, and email verification was causing delivery issues.

## Root Cause
The application was using `window.location.origin` to generate URLs, which works correctly in the browser but can cause issues when:
1. The application is built and deployed from a development environment
2. The Supabase authentication configuration references localhost URLs
3. Environment-specific URL generation is not properly configured
4. Email verification was enabled but emails were not being delivered

## Solution Implemented

### 1. Created Environment-Based Configuration (`src/lib/config.ts`)
- Added centralized URL configuration
- Supports environment variables for domain configuration
- Fallback to `window.location.origin` when available

### 2. Updated Authentication Flow (`src/hooks/useAuth.tsx`)
- Modified `signUp` function to use `config.authRedirectUrl`
- Modified `resetPassword` function to use `config.authRedirectUrl`
- Ensures email verification links point to the correct domain

### 3. Updated URL Generation Components
- `src/components/dashboard/LinkGeneratorForm.tsx`
- `src/components/dashboard/QuickLinksDisplay.tsx`
- `src/components/dashboard/GeneratedLinksTable.tsx`
- All now use `config.baseUrl` instead of `window.location.origin`

### 4. Updated Netlify Configuration (`netlify.toml`)
- Added environment variables for production and development contexts
- Configured `VITE_PRODUCTION_DOMAIN` and `VITE_DEVELOPMENT_DOMAIN`

## Setup Instructions

### Step 1: Update Netlify Domain
Replace `your-netlify-domain` in `netlify.toml` with your actual Netlify site name:

```toml
[context.production.environment]
  VITE_PRODUCTION_DOMAIN = "https://your-actual-site-name.netlify.app"
```

### Step 2: Update Supabase Authentication Settings
1. Go to your Supabase project dashboard
2. Navigate to Authentication > URL Configuration
3. Update the following URLs:
   - **Site URL**: `https://your-actual-site-name.netlify.app`
   - **Redirect URLs**: Add `https://your-actual-site-name.netlify.app/onboarding` and `https://your-actual-site-name.netlify.app/reset-password`

### Step 3: Deploy and Test
1. Deploy your application to Netlify
2. Test the sign-up flow to ensure verification emails contain the correct domain
3. Test password reset functionality

## Environment Variables (Optional)
For local development, you can create a `.env.local` file:

```env
VITE_PRODUCTION_DOMAIN=https://your-actual-site-name.netlify.app
VITE_DEVELOPMENT_DOMAIN=http://localhost:8080
```

## Verification
After implementing these changes:
1. New user sign-ups will receive verification emails with the correct Netlify domain
2. Password reset emails will redirect to the correct domain
3. All generated review links will use the correct domain
4. The application will work correctly in both development and production environments

## Files Modified
- `src/lib/config.ts` (new file)
- `src/hooks/useAuth.tsx`
- `src/components/dashboard/LinkGeneratorForm.tsx`
- `src/components/dashboard/QuickLinksDisplay.tsx`
- `src/components/dashboard/GeneratedLinksTable.tsx`
- `netlify.toml`
