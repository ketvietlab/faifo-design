---
title: "QrCode"
description: "A code a phone can scan, drawn on the server."
category: Data Display
order: 12
sources:
  - data-display/qr-code
specimens:
  - record-workspace/qr-code
---
`QrCode` draws a QR symbol as SVG on the server: it prints, scales and needs no script. It is always
dark on a light plate, in either theme, and is named for what scanning does. `qrSvg` returns the
same symbol as a standalone SVG file.

When a service hands you only a picture of the code, such as a login or contact QR returned as
`data:image/png;base64,…`, pass `image: { src, alt }` instead of `value`. It sits on the same light
plate, with a quiet zone, the same sizes and the same caption. `src` takes an inline PNG or JPEG or a
same-origin path; anything else, `javascript:` and remote URLs included, throws a `TypeError`, and
`alt` must say what scanning does.

## When to use

- Use it for a payment request, a link or a pairing code.
- Print what a person must read beside the code; a QR code is not a label.
- Use `image` only when you do not have the text the code carries; encode `value` whenever you do.
