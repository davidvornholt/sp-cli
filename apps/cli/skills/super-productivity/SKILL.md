---
name: super-productivity
description: Read and change the user's tasks, Today list, deadlines, repeating tasks, notes, time tracking, and simple counters (habits) in Super Productivity with the sp command. Use when the user asks about their tasks, to-dos, deadlines, notes, plans for a day, habits, or counters, or wants tasks added, changed, checked off, scheduled, repeated, or tracked, notes written, or a habit or counter updated.
---

# Super Productivity

Run `sp --help` for the commands and `sp <command> --help` for their options.

- sp talks to the running desktop app. If it reports `AppUnreachable` or `TokenUnavailable`, ask the user to start Super Productivity and enable "Misc Settings > Enable local REST API (desktop only)". Don't retry in a loop.
- Pass `--host <ssh host>` when the user says the app runs on another machine.
- `sp tasks list --today --brief` shows the Today list, which holds the tasks due today. Plan a task for today with `--due today`, and take it off with `update <id> --clear-due`. New tasks land on Today when the app shows the Today view.
- Put the project, tags, due date, and estimate in flags, not in the title. Pass `--literal` when a title contains text the app would read as short syntax, such as `#tag`, `+project`, `@date`, or `1h`.
- Subtasks take their project and tags from the parent.
- For time entries, prefer `tasks time --add`, because `--set` can overwrite time that another synced device tracks at the same moment.
- Pipe long Markdown on stdin with `-` and a quoted heredoc (`<<'EOF'`). `tasks update --notes` and `notes update --content` replace what is there, so read it first when adding to it.
- Archive or delete a task, or delete a note, only when the user asks. Deleting a task also deletes its subtasks and can't be undone.
- Set a task up completely before `sp repeats add`: the repeat config copies it, and sp can't change that copy later. Pause or delete a repeat only when the user asks.
- `sp counters` holds the habits the user tracks per day in the app. Change them only when the user asks.
