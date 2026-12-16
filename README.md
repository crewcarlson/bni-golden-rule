# BNI Golden Rule Chapter — Digital Weekly Sheet

A digital version of the printed weekly meeting sheet (agenda + roster), so the chapter doesn't need up to 20 printed copies each week.

- **Live sheet (everyone):** https://crewcarlson.github.io/bni-golden-rule/
- **Edit page (Crew):** https://crewcarlson.github.io/bni-golden-rule/edit.html

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Read-only public view |
| `edit.html` | Same layout, every field editable inline; publishes to GitHub |
| `sheet.js` | Shared renderer used by both pages |
| `styles.css` | Shared styling (screen + print) |
| `data.json` | All sheet content — this is what publishing updates |
| `bni-logo.png` | BNI logo |

No build step: plain HTML/CSS/JS served by GitHub Pages from the `main` branch.

## Editing

1. Open the edit page and click any text to change it. Hover a row to see the **×** remove button; use **+ Add** under a section to add items.
2. Click **Save & Publish**. The first time, you'll be asked for a GitHub token (see below).
3. After publishing, the live page updates in about 30–60 seconds.

**Print** prints sheet 1 (portrait) and the roster (landscape) on two pages. **Download JSON** saves a copy of `data.json`. **Reset** discards unsaved edits. Unsaved edits are kept as a draft in your browser.

## GitHub token setup (one time, free)

1. Open https://github.com/settings/personal-access-tokens/new and sign in.
2. Name the token, pick an expiration, and under **Repository access** choose **Only select repositories → bni-golden-rule**.
3. Under **Permissions → Repository permissions**, set **Contents** to **Read and write**, click **Generate token**, copy it, and paste it into the **GitHub Token** dialog on the edit page.

The token is stored only in that browser's localStorage (`bni_github_pat`), never in the repository. Use **Clear Token** on shared computers.
