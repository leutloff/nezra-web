# Tasks

## 1. Artifact language

- [x] 1.1 Add the English rule to `context` in `openspec/config.yaml` and verify
      `openspec instructions create --json` returns it

## 2. Project skills

- [x] 2.1 Install the core skills with
      `openspec init --scope project --tools claude` and verify 7 skills exist
      in `.agents/skills/` and `openspec/config.yaml` contains
      `skillsScope: project`
- [x] 2.2 Exclude `.claude/skills/` from the ignore rules and verify other files
      in `.claude/` are still ignored

## 3. Integration check

- [x] 3.1 Clone the branch and verify all 7 `.claude/skills/` symlinks resolve
      to a `SKILL.md` and `openspec doctor` reports the root as ok

## Workflow follow-up

- Archive the change after the pull request is approved.
