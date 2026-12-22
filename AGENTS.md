# Command My Wear

Read and follow [the master prompt](doc/master-prompt.md) for every project task. Start with [the documentation index](doc/README.md) and [current status](doc/milestones.md).

Always update the relevant documents and milestone evidence in the same session as project changes. Keep planned, implemented and verified work distinct.

Always use at least one subagent for project work. Give it a concrete, bounded task such as an independent review or a separate implementation area. Coordinate file ownership, review results and integrate fixes before completion. If delegation is unavailable, disclose that limitation.

Update documentation as work progresses. Mark the active milestone when starting, record meaningful decisions and blockers as they arise, then record verification and the next step before finishing. The coordinating agent owns shared documentation unless explicitly delegated.

## GitHub delivery

- Commit and push each completed, verified milestone or standalone change, including documentation fixes, in the same session unless the user asks to keep it local. Do not wait for a separate push request. Group related changes together.
- Confirm the branch and origin (harrrilan/command-my-wear), check for remote changes and review the staged diff. Include updated docs and tests. Exclude unrelated edits, credentials, personal images, private configuration and generated outputs. This repository is public.
- Run checks appropriate to the change. For the app, run npm run build and the relevant browser checks. For docs, verify local links. Fix failures before publishing.
- Push the current project branch to origin and set upstream on first push. Respect protected branches. Never force-push or overwrite remote work. If blocked, preserve the commit, try authorized alternatives and report the exact remaining blocker.
- Verify the remote branch contains the commit, check local status and report a GitHub commit link. A push does not authorize deployment.
