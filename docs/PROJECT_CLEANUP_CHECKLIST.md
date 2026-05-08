# Project Cleanup Checklist

Before using Codex or Claude Code:

- Ensure this folder is the project root
- Run `git init`
- Run `git add .`
- Run `git commit -m "Initial PadelUp starter"`
- Confirm there is no old reference HTML in the root
- Confirm `README.md`, `CLAUDE.md`, and `AGENTS.md` are at the root
- Confirm docs are inside `/docs`
- Confirm there is no accidental `{src` folder
- Confirm `npm install` works
- Confirm `npx expo start` works

After each AI coding session:

- Review changed files
- Run the app
- Commit if good
- Revert if the tool went rogue
