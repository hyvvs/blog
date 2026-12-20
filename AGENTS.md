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

- Retain the eight-point star beside hyvvs, the full seal centred in the footer, the author identity, true black background, single off-white selection, graphite rules, Space Grotesk and IBM Plex Mono. Preserve the four collections in order — Projects, Writing, Studies and Lab.
- Keep the desktop proportions near 35% menu, 4% gutter and 61% figure, with the archive below. Stack the same content on phones. Avoid invented telemetry, themed dashboards, franchise logos, neon effects and decorative card grids.
- The active post supplies the artwork. Use the subtle monochrome texture, dark-image compensation and registration marks on the index. Transition the figure into the full-colour article and preserve its aspect ratio. An entry without a cover uses an excerpt. Never require art direction for individual posts.
- Keep the shared responsive article template, natural reading width, optional margin notes, code, tables, figures, model controls and project links. Test keyboard navigation, reduced motion, Back, deep links, long headings and no-image articles when touching the UI.

## Three environments

1. **Hosted Writing Studio** is a Cloudflare Worker deployed from wrangler.json. Its whole host, including samples, uploads and all APIs, sits behind Cloudflare Access. Require the exact approved email and Cloudflare identity provider, with a 24-hour session. Keep preview URLs disabled. worker/access.js must verify the signed assertion, audience, issuer, origin and owner before any request reaches storage. Fail closed. Keep same-origin and custom-header checks for writes. Never trust an identity header alone or claim ownership on first access.
2. **Local Studio** writes Markdown to the clone and uses local Git with a review step. It cannot verify the hosted GitHub App connection.
3. **Public GitHub Pages** serves only _site/ from the main-branch workflow in .github/workflows/pages.yml. The expected URL is https://hyvvs.github.io/blog/. Keep the /blog/ path prefix, RSS, stable slugs and sitemap working. The first empty build skips deployment until a real post or the documented deployment flag is present. An explicitly saved profile can launch the empty journal. The Studio marker allows removal of the final article.

## Private operations

- See README.md for Worker secrets, recovery and custom domains. Keep all values out of the public tree. The private R2 bucket holds the journal, uploads, sample images and App state. Preserve the active wrapping key. Never expose R2, bypass Access or reuse authentication material across hosts or owners.
- Public Actions builds and private Worker deployments are independent. Build, validate and deploy the Worker with Wrangler using --keep-vars after private code changes. Check signed-in and signed-out behavior separately.
- Keep all 11 examples and eight private reference photographs. The ignored reference-images directory mirrors the R2 samples prefix for local visual checks. Use /?examples=1 to test the complete composition after real posts exist. Never include these assets in the Pages artifact. Record matched desktop and phone screenshots before and after visual changes.
- Back up before migrating private state. Confirm author profile, drafts, attached and unattached uploads, and recovery separately. Never decommission a previous service, its credentials or data without explicit approval.

## Publishing contract

Hosted publication should take one action after setup. Follow the private GitHub App instructions in README.md. Limit installation to hyvvs/blog and repository contents access. Preserve the existing owner checks, encrypted app key, short-lived tokens and Studio retry state. Never request credentials in chat or commit private data.

- Keep the four lead choices in Studio's existing dialog. Preserve the legacy image and wave fields, the knot preset and single-file GLB, MP4 and WebM leads. Keep portraits image-only. Inline media use the same four choices as leads. Collect only renderer-approved paths and never treat code samples as uploads. Keep the opaque iframe sandbox. Test preview with protected subrequests from the child frame blocked, plus independent controls and disposal of multiple figures. Check media reuse, ZIP restore, reader navigation, reduced motion and removal of old assets. Keep the 3D viewer local and lazy. See README for the pinned rebuild command.
- Studio’s visual body uses CodeMirror decorations over Markdown. Keep the writer bundle behind the owner check and out of the Pages manifest. Use the existing Marked lexer, keep literal code intact, and preserve the textarea fallback. Check source switching, caption editing, repeated figures, undo, keyboard navigation, draft switching and ZIP round trips in a browser. Use Markdown block boundaries and document offsets for figure moves. Test touch, mouse, keyboard, edge scrolling, cancelled drops, repeated uploads and one-step undo. Preserve dragging on model canvases for rotation. Share the standalone width parser in studio/figure-size.js between Write and the reader. Test per-occurrence sizes at 30–100% of the column, cancellation, reset and proportional sizing through Preview and the Pages build. Pairs use one atomic editor block and two independent media instances. Keep the two-figure parser and theme/pairs.css shared between Write and the reader. Check stacked layouts, moving either cell, divider cancellation, per-cell sizing, file reuse and restoring ZIP backups. The rebuild steps are in README.md.
- Trace the flow through studio/app.js, worker/index.js, worker/github.js, then .github/workflows/pages.yml. The shared Markdown renderer is worker/engine.js.
- Save privately first. Sync current published Markdown, referenced images and the public profile together. Respect edits made directly on GitHub. Avoid force pushes, unrelated deletions and changes to publication gates as a shortcut.
- Keep drafts, future entries, backups and demo content out of the public build. The private demo journal is accessible via Browse examples. Never publish mock writing as the author's work.
- GitHub authentication, Contents access, a successful commit, an Actions run and a working Pages URL are separate checks. The integration tests simulate GitHub. Verify live status separately and report any remaining dependency. For end-to-end testing, use an approved real post or an isolated test destination.
