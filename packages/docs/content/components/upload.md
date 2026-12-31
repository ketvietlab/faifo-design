---
title: "Upload"
description: "File inputs, drop zones and image grids."
category: Data Entry
order: 6
sources:
  - forms/upload
specimens:
  - form-controls/uploads
  - form-controls/upload-picture-islands
readme:
  - Picture-grid uploads
---
`FileUpload` is a native file input with the design system's frame. `DropZone` adds a drop target
and a list of chosen files; `ImageDropZone` is the image-only surface with thumbnails and inline
actions.

## When to use

- The native input owns submission. The application owns transport, storage and the URLs of stored
  files.
- Use `ImageDropZone` when the files are pictures the reader arranges.
- Set `form` to the target form's ID when a `FileUpload` or `DropZone` input belongs to
  a separate form. The example links the invoice picker to a multipart form by ID.
  In React JSX, set `encType="multipart/form-data"` on the form.
- Use `<DropZone variant="picture-grid" readOnly />` with the field's ID, name, label and
  items when viewers can browse the existing pictures. Preview and the item actions
  supplied by the application stay available. The grid omits the picker and accepts no drops.
  The visible field label names the read-only group through `aria-labelledby`.
- Pass `pictureLayout="cover"` to a picture grid in a narrow column: the first picture spans the row,
  the rest are square in three columns, and the add tile spans the row while there are no pictures.
  In a wide column keep the default cards,
  or the first picture grows as wide as the column.
- Pass `addTile="compact"` to a picture grid inside a row of a larger form: below 48rem the add
  tile's least height is `--faifo-control-height-lg`. Its columns and the wider screens do not change,
  and it combines with either layout.
- Pass `partial` when a mixed batch should keep its valid files. A picture grid then takes
  each file that matches `accept`, fits `maxFileSize` and fits under `maxItems`, in the order
  chosen, and passes the others to `onRejected` with the reason for each. `accept` still filters
  the system file picker. Show the reasons in a `Notice` that names each file, as the partial
  gallery example does, and clear it when `onRejected` reports an empty list. A wrong type or size
  is reported as such even when the grid is full; only a valid file without a place is `limit`.
  A plain `DropZone` takes the same props for files chosen or dropped on its frame, with
  `maxItems` counted per batch; without `multiple` it keeps the first valid file of a drop.
  A host that handles a `FileUpload` itself can call `sortUploadFiles` for the same check.
- Pass `onReorder` when readers set the order of the pictures. Each picture gets a Move handle
  beside Preview that drags, or moves with the arrow, Home and End keys. The handler receives
  every item id in the new order. The pictures themselves never drag as files, so dropping one
  on the Add tile does not upload a copy.
