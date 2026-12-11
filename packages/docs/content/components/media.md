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
  - interactions/lightbox-update
---
`Attachments` lists the files of a record, `MediaGallery` shows its pictures and `Thumbnail` is the
square object image used in rows and cards. `lightbox` is the image viewer island: zoom, pan, pinch
and keyboard paging over a set of pictures.

In React, use `LightboxIsland` to [mount the standalone island](/develop/react/#mount-stateful-islands).

## When to use

- Storage URLs and mutations stay in the application; the components render authorized results.
- Use `Thumbnail` for objects and `Avatar` for people.

## Update an open gallery

When the application renders its own triggers, use `createLightbox` from `faifo-design` and call
`viewer.open(items, index, trigger)` as usual. If the gallery changes while that viewer is open,
pass the replacement list to `viewer.update(items)`.

- The viewer matches the selected image by exact `src`. Use distinct URLs to identify different
  images. If a URL occurs more than once, the first match in the new list wins. The matching image
  keeps its zoom and pan, even if its position, caption or alternative text changes.
- If the selected URL is gone, the viewer selects the next surviving image in the old order, or
  the closest surviving previous image. If no old URLs survive, it uses the old index clamped to
  the new list. A different image starts at fit size with no pan. Any gesture on the old image
  ends without changing or closing the new image.
- Focus stays on its current control if it remains available. If that control disappears or
  becomes disabled, focus moves to Close. Escape, Close and an empty update all return focus to
  the original trigger if it is still present. Updating a closed viewer does nothing.
- `onChange` receives the new zero-based index if the index or selected URL changes, and `null`
  when an empty update closes the viewer. A caption-only update at the same index does not call it.

The standard `lightbox` island and the uncontrolled HTML and React adapters keep their existing
configuration and lifecycle behavior.
