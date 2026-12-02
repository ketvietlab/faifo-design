<!-- Title and description in English. See AGENTS.md. -->

## Changes

<!-- What the problem was, how it is fixed, and why this way. -->

## Branch flow

- [ ] The pull request targets `integration`; only the promotion pull request with head
      `integration` targets `develop`; `main` takes only `release/<version>` or `hotfix/<version>`.
- [ ] No customer name, internal domain, secret or real data: the repository and the package are
      public.
- [ ] No former names; every identifier of the design system says `faifo`.

## Design system

- [ ] A change to the API or behaviour of the package: a `###` entry is added under
      `## Unreleased` in `packages/faifo-design/CHANGELOG.md`.
- [ ] A new component or export: it has a specimen, a test, `inventory-policy.json`, `registry.ts`
      and a documentation page under `packages/docs/content/components`.
- [ ] The documentation of every changed behaviour or contract is updated in the same change.

## Local verification

<!-- Integration has no CI: write the commands that ran and their results. Do not write "CI green". -->

```text
# Commands and results
```

## Not verified

<!-- What did not run, and why. -->
