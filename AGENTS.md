# After Hours · Project guide

This is an existing personal technical journal and project portfolio. Read README.md for setup and publishing. Preserve the current design and authoring experience when working on infrastructure.

## Development

- Use Node.js 22 or newer. No dependency installation is needed.
- Run `npm run dev` and open http://127.0.0.1:5173/ for the journal and /studio/ for local editing. Keep the development server local.
- Run `npm test` and `npm run build` for changes. For Worker changes also run `npm run worker` and `node scripts/validate-artifact.mjs`.
- Edit sources in theme/, studio/, worker/ and scripts/. Avoid hand-editing generated dist/ or _site/. The bundler concatenates Worker modules, so keep top-level names unique and include new modules in scripts/bundle.mjs.
- Start from the current main branch and preserve other commits. A Studio publication may update content while you work.

## Design baseline

The approved B2.2 design is implemented in theme/. Use the running site as the reference. The aim is a quiet, personal engineering notebook, with the lighting and spatial restraint of an underground workshop, the precision of industrial design and the typography of a contemporary editorial portfolio.

- Retain the three-stroke mark, author identity, true black background, single off-white selection, graphite rules, Space Grotesk and IBM Plex Mono. Preserve the four collections in order — Projects, Writing, Studies and Lab.
- Keep the desktop proportions near 35% menu, 4% gutter and 61% figure, with the archive below. Stack the same content on phones. Avoid invented telemetry, themed dashboards, franchise logos, neon effects and decorative card grids.
- The active post supplies the artwork. Use the subtle monochrome texture, dark-image compensation and registration marks on the index. Transition the figure into the full-colour article and preserve its aspect ratio. An entry without a cover uses an excerpt. Never require art direction for individual posts.
- Keep the shared responsive article template, natural reading width, optional margin notes, code, tables, figures, model controls and project links. Test keyboard navigation, reduced motion, Back, deep links, long headings and no-image articles when touching the UI.

## Three environments

1. **Hosted Writing Studio** is an owner-only Worker with private R2 storage. Its project deployment, secrets and persistent data are separate from this GitHub checkout. An edit on main does not deploy the hosted editor. Never replace the hosted project or change its audience to resolve an access issue.
2. **Local Studio** writes Markdown to the clone and uses local Git with a review step. It cannot verify the hosted GitHub App connection.
3. **Public GitHub Pages** serves only _site/ from the main-branch workflow in .github/workflows/pages.yml. The expected URL is https://hyvvs.github.io/blog/. Keep the /blog/ path prefix, RSS, stable slugs and sitemap working. The first empty build skips deployment until a real post or the documented deployment flag is present. The Studio marker allows removal of the final article.

## Publishing contract

Hosted publication should take one action after setup. Follow the private GitHub App instructions in README.md. Limit installation to hyvvs/blog and repository contents access. Preserve the existing owner checks, encrypted app key, short-lived tokens and Studio retry state. Never request credentials in chat or commit private data.

- Trace the flow through studio/app.js, worker/index.js, worker/github.js, then .github/workflows/pages.yml. The shared Markdown renderer is worker/engine.js.
- Save privately first. Sync current published Markdown, referenced images and the public profile together. Respect edits made directly on GitHub. Avoid force pushes, unrelated deletions and changes to publication gates as a shortcut.
- Keep drafts, future entries, backups and demo content out of the public build. The private demo journal is accessible via Browse examples. Never publish mock writing as the author's work.
- GitHub authentication, Contents access, a successful commit, an Actions run and a working Pages URL are separate checks. The integration tests simulate GitHub. Verify live status separately and report any remaining dependency. For end-to-end testing, use an approved real post or an isolated test destination.
