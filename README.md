# Focus Flow

A small Pomodoro-style focus timer for the browser — no build step, no dependencies.

## Features

- **Focus / Short Break / Long Break** modes (25 / 5 / 15 minutes)
- Animated countdown ring with a live time display
- **Task list** — add tasks, mark them done, and track how many focus sessions ("pomos") were spent on each
- **Daily session count** and a **day streak** that increments when you complete a focus session on consecutive days
- State is saved to `localStorage`, so your tasks, streak, and session count persist across reloads

## Usage

Just open [index.html](index.html) in a browser — there's nothing to install or build.

1. Pick a mode (Focus, Short Break, or Long Break)
2. Optionally add a task and select it as the active task
3. Press **Start**; when the timer hits zero it dings and resets automatically
4. Completed focus sessions count toward today's session total and your streak
