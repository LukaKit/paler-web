# Production deploy setup (Workload Identity Federation)

Deploys run only in GitHub Actions (`.github/workflows/deploy.yml`). The workflow logs in to
Google Cloud **without a key**: GitHub issues a short-lived OIDC token, and Google trusts it
only when it comes from `.github/workflows/deploy.yml` on `main` in `LukaKit/paler-web`.

One-time setup, run by the project owner in [Cloud Shell](https://shell.cloud.google.com/?project=<PROJECT_ID>).

## 1. Variables

```bash
PROJECT_ID=<PROJECT_ID>
REPO=LukaKit/paler-web
gcloud config set project "$PROJECT_ID"
PROJECT_NUMBER=$(gcloud projects describe "$PROJECT_ID" --format='value(projectNumber)')
SA="github-deploy@$PROJECT_ID.iam.gserviceaccount.com"
```

Check that Firestore and Storage were created in Frankfurt. Both lines must say
`europe-west3` (`EUROPE-WEST3` for Storage). If not, stop: the location can't be changed.

```bash
gcloud firestore databases describe --database='(default)' --format='value(locationId)'
gcloud storage buckets describe "gs://$PROJECT_ID.firebasestorage.app" --format='value(location)'
```

## 2. Enable the APIs the deploy uses

```bash
gcloud services enable \
  iamcredentials.googleapis.com sts.googleapis.com cloudresourcemanager.googleapis.com \
  serviceusage.googleapis.com cloudbilling.googleapis.com firebase.googleapis.com \
  firebasehosting.googleapis.com firebaserules.googleapis.com firestore.googleapis.com \
  firebasestorage.googleapis.com firebaseextensions.googleapis.com \
  cloudfunctions.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com \
  run.googleapis.com eventarc.googleapis.com pubsub.googleapis.com cloudscheduler.googleapis.com
```

## 3. Deploy service account and its roles

```bash
gcloud iam service-accounts create github-deploy --display-name="GitHub Actions deploy"

# A new service account takes a little while to be visible everywhere; granting roles at
# once fails with "Service account … does not exist".
sleep 30

for ROLE in \
  roles/firebase.viewer \
  roles/firebasehosting.admin \
  roles/firebaserules.admin \
  roles/datastore.indexAdmin \
  roles/datastore.viewer \
  roles/cloudfunctions.admin \
  roles/run.admin \
  roles/artifactregistry.admin \
  roles/cloudscheduler.admin \
  roles/iam.serviceAccountUser \
  roles/serviceusage.serviceUsageConsumer \
  roles/firebaseextensions.viewer
do
  gcloud projects add-iam-policy-binding "$PROJECT_ID" \
    --member="serviceAccount:$SA" --role="$ROLE" --condition=None --quiet >/dev/null
  echo "granted $ROLE"
done
```

`granted …` is printed even when a grant fails, so check the result. It must list all 12
roles above; if one is missing, run the loop again (granting twice is harmless):

```bash
gcloud projects get-iam-policy "$PROJECT_ID" \
  --flatten="bindings[].members" \
  --filter="bindings.members:serviceAccount:$SA" \
  --format="value(bindings.role)" | sort
```

| Role                                | Why                                                           |
| ----------------------------------- | ------------------------------------------------------------- |
| `firebase.viewer`                   | CLI reads project info                                        |
| `firebasehosting.admin`             | Hosting releases                                              |
| `firebaserules.admin`               | Firestore + Storage rules                                     |
| `datastore.indexAdmin`              | Firestore indexes                                             |
| `datastore.viewer`                  | Build-time prerender reads published content                  |
| `cloudfunctions.admin`, `run.admin` | Deploy 2nd-gen functions and make HTTP ones public            |
| `artifactregistry.admin`            | Functions container images + cleanup policy                   |
| `cloudscheduler.admin`              | Scheduled function (deletions of old personal data)  |
| `iam.serviceAccountUser`            | Functions run as the default compute service account          |
| `serviceusage.serviceUsageConsumer` | CLI checks which APIs are enabled                             |
| `firebaseextensions.viewer`         | `firebase deploy` lists extensions before deploying functions |

The deploy account can't read or write content (except reading for the build), manage users, or
change IAM.

## 4. Trust GitHub (only deploy.yml on main)

```bash
gcloud iam workload-identity-pools create github \
  --location=global --display-name="GitHub Actions"

gcloud iam workload-identity-pools providers create-oidc paler \
  --location=global --workload-identity-pool=github --display-name="Paler deploy" \
  --issuer-uri="https://token.actions.githubusercontent.com" \
  --attribute-mapping="google.subject=assertion.sub,attribute.repository=assertion.repository,attribute.workflow_ref=assertion.workflow_ref" \
  --attribute-condition="assertion.workflow_ref == '$REPO/.github/workflows/deploy.yml@refs/heads/main'"

gcloud iam service-accounts add-iam-policy-binding "$SA" \
  --role=roles/iam.workloadIdentityUser \
  --member="principalSet://iam.googleapis.com/projects/$PROJECT_NUMBER/locations/global/workloadIdentityPools/github/attribute.repository/$REPO"
```

## 5. Tell GitHub which provider to use

```bash
gcloud iam workload-identity-pools providers describe paler \
  --location=global --workload-identity-pool=github --format='value(name)'
```

Add the printed value (`projects/<number>/locations/global/workloadIdentityPools/github/providers/paler`)
as the repository **variable** `GCP_WIF_PROVIDER` (Settings → Secrets and variables → Actions →
Variables). It is not a secret. No `FIREBASE_SERVICE_ACCOUNT` secret is needed.

## 6. Production environment (recommended)

In GitHub: Settings → Environments → **New environment** → name it `production` →
tick **Required reviewers** and add yourself → Save. Every deploy then waits for your
approval in the Actions tab before it touches Firebase.

## 7. First content and the first staff account

The build reads the site details and pages from Firestore, so **every deploy fails until they
exist**, a backend deploy too. In Cloud Shell:

```bash
git clone https://github.com/LukaKit/paler-web.git && cd paler-web
node scripts/seed-production.mjs "$PROJECT_ID"
```

It creates six documents and never overwrites existing ones, so it can be repeated.

Create the account in the Firebase console (Authentication → Users → Add user), then give it
its roles. The last line printed shows the roles that were saved:

```bash
node scripts/staff-roles.mjs "$PROJECT_ID" <EMAIL> admin,editor,mechanic
```

## What a deploy does

`.github/workflows/deploy.yml`, started with `gh workflow run deploy.yml --ref main -f target=…`:

1. refuses to run from any branch but `main`, and stops if the two variables are missing;
2. `npm ci`, then all tests (on their own emulators), lint and typecheck — no credentials yet;
3. logs in to Google without a key, builds (prerendering reads published content);
4. for a backend deploy, sets the Artifact Registry cleanup policy (old function images are
   deleted after a day). On a new project it can't exist yet, so the very first backend deploy
   ends with "could not set up cleanup policy" and must be run once more;
5. deploys: `frontend` = Hosting (site + CMS), `backend` = Functions + Firestore and Storage
   rules and indexes, `all` = both; `content` = the live commit with new content, started by
   the staff app (`docs/rebuild-on-publish.md`).

## If a deploy fails on permissions

The error names the missing permission (e.g. `eventarc.triggers.create`). Grant the narrowest
role containing it to `github-deploy@…` with the step 3 command and re-run the workflow.

## If the repository is renamed or moved

Google matches the repository name exactly (case-sensitive, e.g. `LukaKit`), so after a rename
or transfer, deploys are rejected until the trust is updated. In Cloud Shell, with step 1's
variables plus `OLD_REPO` and `NEW_REPO` (exact `owner/name` as GitHub shows it):

```bash
POOL="principalSet://iam.googleapis.com/projects/$PROJECT_NUMBER/locations/global/workloadIdentityPools/github/attribute.repository"

gcloud iam workload-identity-pools providers update-oidc paler \
  --location=global --workload-identity-pool=github \
  --attribute-condition="assertion.workflow_ref == '$NEW_REPO/.github/workflows/deploy.yml@refs/heads/main'"

gcloud iam service-accounts add-iam-policy-binding "$SA" \
  --role=roles/iam.workloadIdentityUser --member="$POOL/$NEW_REPO"

gcloud iam service-accounts remove-iam-policy-binding "$SA" \
  --role=roles/iam.workloadIdentityUser --member="$POOL/$OLD_REPO"
```

Repository variables move with the repo; nothing changes on the Firebase side.
