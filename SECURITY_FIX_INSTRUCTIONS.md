# Security Fix Instructions - Removing Exposed Secrets

## ⚠️ CRITICAL: Your Twilio credentials have been exposed in git history

GitHub has blocked your push because it detected Twilio credentials in your repository history.

## Immediate Actions Required

### 1. Rotate Your Twilio Credentials (DO THIS FIRST!)
Since your credentials were exposed, you should rotate them immediately:

1. Go to https://console.twilio.com
2. Navigate to Account > API keys & tokens
3. Generate new Auth Token
4. Update your local `.env.local` and `Web_Backend/.env` files with the new token
5. **NEVER commit these files to git**

### 2. Clean Git History

You need to remove the sensitive files from your entire git history. Here are your options:

#### Option A: Using git filter-repo (Recommended)

First, install git-filter-repo:
```powershell
pip install git-filter-repo
```

Then remove the sensitive files from history:
```powershell
cd C:\laragon\www\Marine_RTTS

# Remove .env files from history
git filter-repo --path .env.local --invert-paths --force
git filter-repo --path Web_Backend/.env --invert-paths --force

# Remove documentation with hardcoded secrets (old versions)
git filter-repo --path TWILIO_SMS_INTEGRATION.md --invert-paths --force
git filter-repo --path Java_Services/TEST_SMS_ALERT.md --invert-paths --force
```

#### Option B: Create a Fresh Repository (Easiest)

If you don't have important git history to preserve:

```powershell
cd C:\laragon\www\Marine_RTTS

# Remove git history
Remove-Item -Recurse -Force .git

# Initialize fresh repository
git init
git add .
git commit -m "Initial commit with security fixes"

# Add remote and push
git remote add origin https://github.com/AlwinTwac/Marine_RTTS.git
git branch -M master
git push -u origin master --force
```

#### Option C: Using BFG Repo-Cleaner

Download BFG from https://rtyley.github.io/bfg-repo-cleaner/

```powershell
# Create a fresh clone
cd C:\laragon\www
git clone --mirror https://github.com/AlwinTwac/Marine_RTTS.git Marine_RTTS-mirror
cd Marine_RTTS-mirror

# Remove files
java -jar bfg.jar --delete-files .env.local
java -jar bfg.jar --delete-files .env

# Clean up
git reflog expire --expire=now --all
git gc --prune=now --aggressive

# Push cleaned history
git push --force
```

### 3. Verify .env Files Are Ignored

After cleaning history, verify your `.env` files are properly ignored:

```powershell
cd C:\laragon\www\Marine_RTTS

# Check git status - .env files should NOT appear
git status

# If they appear, ensure .gitignore is correct
cat .gitignore
```

### 4. Stage and Commit Security Fixes

```powershell
# Add the security improvements
git add .gitignore
git add .env.example
git add Web_Backend/.env.example
git add TWILIO_SMS_INTEGRATION.md
git add Java_Services/TEST_SMS_ALERT.md
git add SECURITY_FIX_INSTRUCTIONS.md

# Commit
git commit -m "Security fix: Remove exposed credentials and add .gitignore"

# Push
git push origin master
```

## Files That Should NEVER Be Committed

- `.env`
- `.env.local`
- `.env.production`
- `Web_Backend/.env`
- Any file containing API keys, passwords, or tokens

## Files That SHOULD Be Committed

- `.env.example` (template with placeholder values)
- `.gitignore` (to prevent accidental commits)
- Documentation files (with placeholders, not real credentials)

## Verification Checklist

- [ ] Twilio credentials rotated in Twilio console
- [ ] Local `.env` files updated with new credentials
- [ ] Git history cleaned (no secrets in any commit)
- [ ] `.gitignore` file created and committed
- [ ] `.env.example` files created with placeholders
- [ ] Documentation updated to remove hardcoded secrets
- [ ] Successfully pushed to GitHub without errors
- [ ] Verified `.env` files are not tracked by git

## Prevention for Future

1. **Always use .env files for secrets** - Never hardcode them
2. **Always add .env to .gitignore** - Before first commit
3. **Use .env.example for documentation** - With placeholder values
4. **Review commits before pushing** - Check for sensitive data
5. **Use pre-commit hooks** - To scan for secrets automatically

## Need Help?

If you're still having issues:
1. Check GitHub's documentation: https://docs.github.com/code-security/secret-scanning/working-with-secret-scanning-and-push-protection
2. Contact GitHub support if you need help removing sensitive data
3. Ensure you've rotated ALL exposed credentials

## Alternative: Allow the Secret (NOT RECOMMENDED)

GitHub provides a link to allow the secret, but this is **NOT RECOMMENDED** as it leaves your credentials exposed publicly. Only use this if:
- This is a test/demo account with no real value
- You plan to rotate credentials immediately after
- You understand the security risks

Link provided by GitHub:
https://github.com/AlwinTwac/Marine_RTTS/security/secret-scanning/unblock-secret/359vQ2RcReB3ORxSTs87Ti3qV8Y
