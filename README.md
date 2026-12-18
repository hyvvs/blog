# After Hours

A personal technical journal and portfolio for **hyvvs**. Projects, Writing, Studies and Lab share a single editorial template. The interface preserves the B2.2 black index, its Space Grotesk and IBM Plex Mono typography, the transition from a monochrome preview to a full-colour figure, and the interactive standing wave.

## Start writing

Use Node.js 22 or newer. There are no package installation steps.

```sh
git clone https://github.com/hyvvs/blog.git
cd blog
npm run dev
```

Open [the journal](http://127.0.0.1:5173/) or [Studio](http://127.0.0.1:5173/studio/). Studio is a local authoring tool. Keep the development server on your own computer. Serve only the built directory on the public web.

1. Choose **Author profile** and set a name or alias, bio and up to six optional HTTPS links.
2. Choose **New**, pick a collection and write Markdown. Adding an image, summary, margin note or project links is optional. Use **Preview** to check desktop and phone layouts.
3. Choose **Save post**. A draft stays under `.private/drafts/`. Choose **Published** and save to write a Markdown file under `content/posts/`. Uploaded files used by that post are copied into `content/images/`. You can edit the same files in your code editor. Reload Studio after external changes. It rejects stale saves.
4. In the local Studio choose **Publish to GitHub**, review the file list and select **Push to main**. This uses the Git credentials already configured on your computer. You can also use the terminal commands below. Review the content changes before pushing. This repository is public. Do not commit any private material, including scheduled or unpublished files. Changing back to Draft removes a post from the next build but cannot erase Git history. Remove unused public media explicitly.

```sh
git add content
git diff --cached --stat
git commit -m "Publish notebook entry"
git push origin main
```

Local changes stay on your machine until committed. When adding posts manually, use one lowercase, hyphenated filename per post, for example `content/posts/first-measurement.md`.

```markdown
---
title: My first measurement
date: 2026-01-03
collection: Studies
---

I repeated the measurement at three distances.

## Method

The instrument stayed in one place while I moved the target.
```

The supported front matter is one field per line. Use JSON double quotes for multiline values or punctuation. Optional keys are `summary`, `note`, `image`, `alt`, `credit`, `source`, `repo` and `demo`. Set `interactive: wave` to include the standing-wave model. A slug defaults to the filename and stays fixed when the title changes. Use `images/example.jpg` for a media path under content, including inline Markdown images. Inline uploads can use regular Markdown, optional titles or reference definitions. The publisher includes only displayed images, so a Markdown example in a code block does not publish an upload. An absent local image blocks the build and leaves the previous deployment in place. Remote images require HTTPS. Markdown supports code fences, lists, links, tables and quotes. For math use double dollar signs for display equations. Pages with equations load KaTeX from jsDelivr. The site escapes raw HTML.

## Publishing

In [GitHub Pages settings](https://github.com/hyvvs/blog/settings/pages) choose **GitHub Actions** as the build source. The workflow tests and builds each main push, then deploys the site to GitHub Pages when a real post is available. The first empty build intentionally excludes all private examples. If you remove the final post and want to deploy the empty index, set the Actions variable `PUBLISH_EMPTY_SITE` to `true`. A daily build checks dates in UTC. For a different base URL, set the Actions variable `BLOG_URL` including the trailing slash. The default is `https://hyvvs.github.io/blog/`.

```sh
npm test
npm run build
```

The public output is `_site/`. It contains no editor, backup or draft files. Post URLs are under `posts/<slug>/`. The build provides an RSS feed at `feed.xml` and a sitemap. The site is designed for a personal collection. It paginates the archive and keeps media separate but embeds the published post text to support immediate navigation.

## Automatic publishing from hosted Studio

Open the private Writing Studio and choose **Connect GitHub**. On a phone, open **Posts** first. Setup is required once for this site.

1. Choose **Continue to GitHub** while signed into **hyvvs** and create the private GitHub App. The app asks for repository contents access to commit Markdown and images.
2. Follow **Install the app**. Choose **Only select repositories** and select **hyvvs/blog**.
3. In [Pages settings](https://github.com/hyvvs/blog/settings/pages) choose **GitHub Actions** as the source. Make sure Actions is enabled for the repository.
4. Return to Studio. Review the existing published entries and choose **Enable automatic publishing**. Initial setup syncs any current published posts. A blank journal creates no commit.

For each new post, select **Published** and choose **Publish**. Studio saves your work privately first. It sends current published entries, the public author profile and referenced images to main together. GitHub Actions tests the site and deploys to [the public journal](https://hyvvs.github.io/blog/). A commit can finish before the Pages build. Follow **GitHub status → Check Pages builds** to see deployment progress. No ZIP transfer is needed.

- **Update live**, changing a live entry to Draft, deleting a live entry and a profile save also sync. Git history retains previously published files. The content/.studio-published marker lets Pages rebuild an empty journal when the last entry is removed.
- Future-dated entries stay off GitHub until a sync on or after their UTC date. Use **GitHub status → Sync now** when due or publish another entry. The daily Pages workflow can only rebuild content already committed to GitHub.
- **Browse examples** opens the mock journal even after your first post. Example text lives in the development sources and never goes into the public site or the automatic content commit.
- If a push fails, your private save is retained. Use **Retry sync**. The first sync protects existing GitHub files. Later syncs stop if an owned file has changed in GitHub since the last successful push. To resolve a conflict, incorporate the remote changes in Studio and make the file contents identical on both sides, or restore the last synced file in Git before retrying. Other Markdown entries on GitHub are preserved and remain independent of Studio.
- **Pause** suspends automatic pushes. **Disconnect** deletes the encrypted application key. Remove the installation in GitHub to revoke access there too. Neither option takes existing content offline.

Hosted publishing requires owner-only access, the BUCKET binding and the **STUDIO_WRAP_KEY** server secret (32 random bytes, base64). The app key is encrypted with AES-GCM and bound to the owner. Never commit secrets, change the wrapping key while connected or paste a token into the editor. After connecting, short-lived installation tokens are requested only for the blog repository. A separate clone continues to use local Git and the manual review button.

**Private backup** includes drafts, media and the profile. Keep the ZIP outside the public checkout. To restore into the hosted editor, choose **Import Markdown, ZIP or editor JSON**. Entries import as drafts and existing slugs are skipped. The earlier After Hours offline editor’s saved JSON backups are also accepted as private drafts. Restore the author profile separately from `content/profile.json`. To restore a local backup use the archived files directly. The previous mockup's sample text and reference images are for private evaluation and never included in the static build. Their source links appear beside the figures.

The hosted Worker requires an owner-only access policy and a private R2 binding named BUCKET. The first authenticated Studio visit pins the owner's platform identity. Open Studio before considering any wider audience. Use the static build for public hosting.

## Structure

- `theme/` contains the index, reading layout, interaction code, fonts and font licences.
- `studio/` contains the browser editor.
- `worker/engine.js` formats Markdown, pages and RSS. `worker/index.js` handles file persistence, previews and owner authorisation.
- `scripts/` contains the local file adapter, test suite and build tools.
- `vendor/` includes Marked and fflate with licences.
