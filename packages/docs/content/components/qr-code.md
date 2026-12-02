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

## When to use

- Use it for a payment request, a link or a pairing code.
- Print what a person must read beside the code; a QR code is not a label.
