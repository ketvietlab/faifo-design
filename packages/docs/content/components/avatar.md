---
title: "Avatar"
description: "People and named things with stable fallbacks."
category: Data Display
order: 1
sources:
  - primitives/status
  - record/display
only:
  - Avatar
  - AvatarProps
  - MediaLabel
  - initials
  - AvatarGroup
  - Person
  - PersonProps
specimens:
  - status/identity
  - record-workspace/record-display
---
`Avatar` shows a person's picture or their initials on a stable colour. `AvatarGroup` stacks
several, `Person` pairs an avatar with a name and a second line, and `MediaLabel` is a readable row
name with optional media.

## When to use

- Use `Avatar` for people. Objects use `Thumbnail`.
- A missing image is not an error: initials and a placeholder keep rows aligned.
