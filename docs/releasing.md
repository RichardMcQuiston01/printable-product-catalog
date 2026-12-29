# Releasing

How a version reaches npm. Nothing here runs by itself: a release starts when you publish a GitHub release.

## One-time setup

1. In the GitHub repository settings, set **Pages > Source** to "GitHub Actions" so the demo can deploy.
2. Add an `NPM_TOKEN` repository secret (an npm automation token that can publish `@richardmcquiston01/create-printable-catalog`).
3. Make the repository public before the first publish. npm provenance needs a public source repository.

## Before 1.0.0

- [ ] Open the live demo and click through each layout, theme, language, and export button.
- [x] Run `npm run check`, then `npm run example` and open `examples/out/` (HTML, site, and PDF).
- [ ] Run `npm run test:visual` on your machine if you changed any template.
- [x] Have a native speaker review the `es`, `fr`, `de`, and `ar` labels, or note in the README that they are unreviewed (the README says so).
- [ ] Run the Next.js and Vite snippets from [integration.md](integration.md) in real projects.
- [ ] Try Google Fonts export against the live service (tests use a mock).
- [x] Review the public API (below) and decide what to keep experimental.
- [x] Move the `[Unreleased]` changelog entries under the new version and date.

### API review notes

Everything exported from `.`, `./browser`, and `./react` is public and follows semver from 1.0.0. See [api.md](api.md). Open points:

- `templateHelpers` is documented as experimental. Keep that label, or promote it after real custom templates have used it.
- `PageTemplate`, `TemplateContext`, and `ChromeOptions` are the contract for custom templates. A field added later must be optional.
- Error `code` strings (for example `invalid-theme`, `invalid-page-size`) are meant to be stable. Do not rename them without a major version.
- `RenderOptions` and `ExportOptions` only gain optional fields in minor releases.

## Cutting the release

The 1.0.0 version bump and changelog entry are already in the repository (`package.json`, `package-lock.json`, `CHANGELOG.md`). For a later release, bump with:

```bash
npm version <new version> --no-git-tag-version   # edits package.json and the lockfile
```

1. Merge the release branch (version bump and changelog) into `main`.
2. On GitHub, create a release with the tag `v1.0.0` (matching `package.json`) and publish it.
3. The **Release** workflow runs the full check, confirms the tag matches the version, and publishes with provenance.
4. Confirm the package page on npm shows the provenance badge, then try it in a clean folder:

```bash
mkdir try && cd try && npm init -y
npm install @richardmcquiston01/create-printable-catalog
npx @richardmcquiston01/create-printable-catalog --version
```

If the workflow fails before the publish step, fix the problem and publish the release again under a new tag. npm never lets you reuse a version number.
