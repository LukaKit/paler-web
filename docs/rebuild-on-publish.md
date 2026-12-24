# Rebuild on publish

The public site is prerendered, so saved content shows only after a new build. The staff app
starts that build by itself.

1. An editor saves published news, a page or the settings, or withdraws or deletes published
   news. Saving a draft starts nothing.
2. The app calls the `publishSite` function, which checks the `editor` or `admin` role and asks
   GitHub to run `deploy.yml` on `main` with `target=content`.
3. The workflow rebuilds **the commit that is already live** (it reads it from
   `/version.json`) with the current content, and releases Hosting only. Code that is merged
   but not deployed yet doesn't go live this way.
4. The app reads `/version.json` every 15 seconds until the site was built from content read
   after the save, then says "Spletna stran je osvežena". After 12 minutes it stops and says
   that the site isn't refreshed yet.

Deploys run one at a time and GitHub keeps only the newest one waiting. A burst of saves
therefore ends in at most two more builds. It also means that a save can **replace a deploy the
owner started that is still waiting** (it then shows as cancelled): start it again.

## One-time setup (owner)

Do this before the backend deploy that adds `publishSite`: a function that names a missing
secret can't be deployed.

### 1. GitHub token that can only start workflows

GitHub → avatar → **Settings** → **Developer settings** → **Personal access tokens** →
**Fine-grained tokens** → **Generate new token**:

| Field                  | Value                                                  |
| ---------------------- | ------------------------------------------------------ |
| Token name             | `paler rebuild on publish`                             |
| Resource owner         | `LukaKit`                                              |
| Expiration             | 1 year (put the renewal in your calendar)              |
| Repository access      | **Only select repositories** → `paler-web`             |
| Repository permissions | **Actions: Read and write** (Metadata is added itself) |

The token is shown only once. Paste it only into Cloud Shell in the next step.

### 2. Store it in Secret Manager

In [Cloud Shell](https://shell.cloud.google.com/?project=paler-web), one block at a time. The
token isn't shown while you paste it.

```bash
gcloud config set project paler-web && gcloud services enable secretmanager.googleapis.com
```

```bash
read -rsp "GitHub token: " V && echo && printf '%s' "$V" | gcloud secrets create GITHUB_DEPLOY_TOKEN --replication-policy=user-managed --locations=europe-west3 --data-file=- ; unset V
```

The deploy account needs access to this one secret, to connect it with the function:

```bash
gcloud secrets add-iam-policy-binding GITHUB_DEPLOY_TOKEN --member="serviceAccount:github-deploy@paler-web.iam.gserviceaccount.com" --role=roles/secretmanager.admin --condition=None --quiet
```

### 3. Deploy

"deploy all". The website part writes the first `/version.json`, which content runs need.

If the `production` environment ever gets required reviewers, every automatic refresh will wait
for an approval in GitHub.

## Renewing the token

Make a new token as in step 1, then in Cloud Shell:

```bash
read -rsp "GitHub token: " V && echo && printf '%s' "$V" | gcloud secrets versions add GITHUB_DEPLOY_TOKEN --data-file=- ; unset V
```

Then "deploy backend", so the function takes the new version.

## If the app says the refresh didn't start or is late

The content is saved. Look at GitHub → **Actions** → **Deploy**. No new run: the token has
expired or lost its access. A failed run: its log says why. "deploy frontend" refreshes the site
by hand, but also releases all merged code.
