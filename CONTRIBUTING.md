# Contributing

Set up the project as described in the [README](README.md#running-the-site).

## Checking changes

Run these before opening a pull request, in this order:

```sh
pnpm build
pnpm test
pnpm types:check
pnpm lint
pnpm format:check
pnpm credits:check
```

`pnpm build` comes first because it syncs the documentation that the tests and type check read, and the tests in `test/build/` use its output. To run only those, use `pnpm test:build`. They serve the built site in the Workers runtime, and also build a copy of it against a local repository that stands in for Glaux.

`pnpm format` applies the formatting. `pnpm preview` serves the production build.

After changing a dependency, run `pnpm credits:sync` and commit the result.

## Guides

- [Writing News and Blog articles](content/editorial/README.md)
- [Credits data and license texts](credits/README.md)

## Documentation versions

`pnpm glaux:sync` downloads the documentation of every published release and prerelease of Glaux, plus that of `main` as `dev`, into `content/glaux/`. That directory is not committed: do not edit it, and do not add versions by hand. A new release only needs a new sync.

| URL                         | Result                               |
| --------------------------- | ------------------------------------ |
| `/en/docs/<version>/<page>` | That version's page                  |
| `/en/docs/stable/<page>`    | Redirects to the recommended version |
| `/en/docs/<page>`           | Redirects to the recommended version |

The recommended version is the latest release, else the latest prerelease, else `dev`. Unknown versions and pages return 404.

`pnpm dev` and `pnpm build` reuse a complete local copy. They always sync again when `CI` is set.

Heading anchors, link resolution and page order follow Glaux's own documentation viewer. Keep them compatible with it.

## Interface translations

Interface text is in `messages/en.json` and `messages/es.json`, compiled into `src/paraglide/` (generated, not committed).

- Use lowercase snake_case keys.
- Define the same keys and placeholders in both files. `pnpm test` checks this.
- Outside React rendering, such as in `head()`, pass the route language: `m.key({}, { locale })`.

`pnpm i18n:compile` regenerates the messages. The manual and the News and Blog articles are not part of these files.

## Deployment

This section is for maintainers.

The site is the `glaux-website` Worker, configured in `cloudflare.config.ts`. Deployment runs on Cloudflare Workers Builds.

### Workers Builds commands

Set these in the Cloudflare dashboard. The repository cannot configure them.

| Step                   | Command                    |
| ---------------------- | -------------------------- |
| Build                  | `pnpm build`               |
| Deploy, `main`         | `npx cf deploy --prebuilt` |
| Deploy, other branches | `npx cf previews deploy`   |

Build with `pnpm build`, not `cf build`, so that `prebuild` syncs the documentation.

These commands have not been verified in production yet. A dashboard that still runs `wrangler` must be changed when the `cf` configuration reaches `main`. Remove this note after a deployment with these commands succeeds.

### Build variables

All are optional.

| Variable                            | Purpose                                                     |
| ----------------------------------- | ----------------------------------------------------------- |
| `VITE_PUBLIC_POSTHOG_PROJECT_TOKEN` | Analytics, sent from `glauxconsole.dev` only, with both set |
| `VITE_PUBLIC_POSTHOG_HOST`          | Analytics                                                   |
| `GITHUB_TOKEN`                      | Raises GitHub's rate limit during sync. It needs no scopes  |

### Rebuilding when Glaux changes

The [`website-deploy.yml`](https://github.com/Vulpix-Strix/glaux/blob/main/.github/workflows/website-deploy.yml) workflow in the Glaux repository triggers a build when a release changes or `docs/` changes on `main`. It calls a deploy hook of the Worker (Settings, Builds, Deploy Hooks in Cloudflare), stored there as the `WEBSITE_DEPLOY_HOOK` secret. Anyone with that URL can start a build, so never commit it.
