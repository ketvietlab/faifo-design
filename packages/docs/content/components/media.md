---
title: "Attachments and media"
description: "Files, galleries, thumbnails and the image viewer."
category: Data Display
order: 15
sources:
  - record/media
  - interactions/lightbox
specimens:
  - record-workspace/attachments-media
  - interactions/lightbox
---
`Attachments` lists the files of a record, `MediaGallery` shows its pictures and `Thumbnail` is the
square object image used in rows and cards. `lightbox` is the image viewer island: zoom, pan, pinch
and keyboard paging over a set of pictures.

In React, use `LightboxIsland` to [mount the standalone island](/develop/react/#mount-stateful-islands).

## When to use

- Storage URLs and mutations stay in the application; the components render authorized results.
- Use `Thumbnail` for objects and `Avatar` for people.
