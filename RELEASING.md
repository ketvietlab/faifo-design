# Releasing Faifo Design

The owner decides when to release and manually runs the npm publishing workflow. An agent
prepares a release when asked and never publishes to npm or deploys the documentation site
on its own.

## Branch flow

```text
# File: branch flow
feat/* fix/* docs/* chore/*  ->  integration  ->  develop  ->  release/<version>  ->  main
                                                                hotfix/<version>   ->  main  ->  integration
```

1. Feature and fix pull requests merge into `integration` on the author's local evidence.
2. A promotion pull request with head `integration` merges into `develop`. It runs `verify`.
3. `release/<version>` is cut from `develop`. On that branch:
   - set `version` in `packages/faifo-design/package.json`;
   - rename the `## Unreleased` heading of `packages/faifo-design/CHANGELOG.md` to the version
     (keep its entries) in the same change;
   - run `npm run verify` and `npm pack --workspace faifo-design --dry-run`, and read the file list.
4. The release pull request merges into `main` with a merge commit, so the audited commit stays
   reachable. Tag the merge `v<version>`. Cloudflare Workers Builds deploys the documentation
   site automatically from `main`.
5. The owner runs **Publish npm package** from `main` at the tagged release commit.
6. Merge `main` back into `integration` so the version and changelog heading return to the flow.

## Versions

The package follows semantic versioning. Before 1.0 a minor version may break consumers; every
break is listed in the changelog with what replaces it. A renamed token, hook, component or entry
point is a break.

Stable releases use the npm `latest` dist-tag. Prereleases use `next`.

## Configure npm Trusted Publishing

Publishing with provenance requires a public source repository. Once the repository is public
and the workflow is on `main`, the package owner opens the `faifo-design` package settings on
npmjs.com, adds a trusted publisher, and selects GitHub Actions. Use these values.

| Setting | Value |
| ------- | ----- |
| Organization or user | `ketvietlab` |
| Repository | `faifo-design` |
| Workflow filename | `publish-npm.yml` |
| Environment name | Leave blank |
| Allowed actions | Allow direct publishing with `npm publish` |

Set up the trusted publisher when ready for the first release. npm requires the first successful
publish within two days of creating the configuration. The workflow uses GitHub Actions OIDC
and publishes with provenance. See the [npm Trusted Publishing documentation](https://docs.npmjs.com/trusted-publishers/).

## Run the publishing workflow

1. In GitHub, open **Actions → Publish npm package → Run workflow** and select `main`.
2. Enter the exact version from `packages/faifo-design/package.json` at the release commit, such
   as `0.2.0`, and run the workflow.
3. Check the run summary. The workflow runs `npm run verify`, checks the package file list,
   publishes the version, and waits up to 10 minutes for npm to serve it with the expected
   dist-tag, since npm processes a new version for a few minutes first. If the final
   check fails after the publish step succeeds, inspect the version and dist-tag on npm before
   taking further action. The workflow rejects versions already on the registry.

## Checks a release must pass

```bash
# Run from: repository root
npm ci
npm run verify
npm run design:release:check
npm pack --workspace faifo-design --dry-run
```

`design:release:check` requires every registered component to have a catalogue specimen and test
evidence, deprecated pages to carry their notice, and the changelog to have an entry for the
version. `docs:build` (part of `verify`) fails when a registered component has no documentation
page or a link is broken.
