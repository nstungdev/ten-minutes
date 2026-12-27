# 0001. Host the app on Netlify

- Date: 2026-12-27
- Issue: #3

## Context
The app has to open on an iPhone over HTTPS, without an App Store release, and update after each merge to `master`. It is a static site with no server.

## Decision
Netlify is connected to the GitHub repository and builds it with the settings in `netlify.toml`. Deploying from GitHub Actions would give the same result, but needs a Netlify token stored in GitHub and a workflow to maintain.

## Consequences
- Merges deploy without manual steps, and pull requests can get a preview.
- Phrases are in localStorage, which belongs to one site address. Renaming the site or moving to a custom domain leaves saved phrases behind. Revisit this when phrases can be backed up and restored (#6, #7).
