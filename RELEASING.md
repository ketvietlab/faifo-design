# Releasing Faifo Design

Publishing is the owner's decision. An agent prepares a release when asked and never publishes.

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
   reachable. Tag the merge `v<version>`.
5. The owner publishes `faifo-design` from the tag and deploys `packages/docs/dist` built from
   `main`.
6. Merge `main` back into `integration` so the version and changelog heading return to the flow.

## Versions

The package follows semantic versioning. Before 1.0 a minor version may break consumers; every
break is listed in the changelog with what replaces it. A renamed token, hook, component or entry
point is a break.

The first version published under the name `faifo-design` is chosen by the owner when the npm
package is created; until then `package.json` keeps the version of the last release made under
the former name.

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
