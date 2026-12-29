# LVZ Media production guide

Use this offline workspace to plan a production, assign work, review a cut and hand a specific version to the next editor. The same file holds the brief, call sheet, storyboard, task board, media directory, review notes and decisions.

[Get the clean template](dist/LVZ%20Media%20-%20Project%20template.html) · [Read the working guide](docs/working-guide.md)

## Start a project

1. Use **Download raw file** on the clean template. Open the saved HTML in a browser with JavaScript enabled.
2. Name the production and choose a starting plan. Live events, interviews, films, design and social video each have different tasks, roles, checks and outputs. **Blank project** starts empty.
3. Confirm the frame rate and select **Create project**. Open **Setup → Project** for the brief and **Tasks → All tasks** for the next assignment.
4. Use **Directory → All links → Sheet rows** to prepare the single directory at the project root. Check access to the folder and guide before sharing.
5. Use **Save & share → Save working copy**. Reopen the download, check the revision and hand it off according to the project’s access rules.

**Saved here** means a draft belongs to that browser profile. Save a working copy to carry edits between devices. Local movies travel separately. No names, links or media from a prior production are needed to start.

## Maintain the template

Run the following commands inside `production-guide/`. Building the HTML uses the Python 3 standard library. The isolated checks also use Node.js 20 or later.

```sh
python3 build.py
python3 -m unittest test_build
node checks/template_roundtrip.cjs "dist/LVZ Media - Project template.html"
node checks/draft_conflicts.cjs
node --test checks/captions.test.cjs
```

Edit the starter plans in `src/post/starters.json` and the playbooks in `src/sources/handbook.json`. The builder combines the numbered scripts, styles and generic content into the download and writes a SHA-256 checksum beside it. Check that the generated file opens to **Start a project** before updating the distribution.

Only the clean template, generic source, synthetic tests and instructions belong here. Store working copies, backups, contact details, production images, restricted links and signed decisions in the project’s own storage. The guide cannot change membership, send messages, sync live assignments or publish media.
