import type { RenderResult as TemplateResult } from '../../renderer.ts'
import { encodeQr } from './encode.ts'
import type { QrErrorCorrection } from './encode.ts'

export type { QrErrorCorrection } from './encode.ts'

export const HOOKS = ['qr-code', 'qr-code-symbol', 'qr-code-caption'] as const

/** Modules of light margin around the symbol, as the standard asks for. */
export const QR_QUIET_ZONE = 4

/** A QR code someone else already drew, such as the image a messaging service returns for a login or a contact. */
export type QrCodeImage = {
  /**
   * A `data:image/png;base64,` or `data:image/jpeg;base64,` URL, or a same-origin path that starts
   * with one `/`. Anything else, `javascript:` and remote URLs among them, throws a `TypeError`.
   */
  src: string
  /** What scanning it does, such as "Scan with Zalo to add Example Shop as a friend". Required and not blank. */
  alt: string
}

type QrCodeFrame = {
  /** Printed under the symbol for people who cannot scan it, such as the account and the amount. */
  caption?: string | TemplateResult | null
  size?: 'small' | 'default' | 'large'
}

export type QrCodeProps = QrCodeFrame &
  (
    | {
        /** The text the code carries, such as a payment request. Encoded as UTF-8. */
        value: string
        /** The accessible name of the symbol: what scanning it does, such as "Pay 13,020,000 ₫ by bank transfer". */
        label: string
        errorCorrection?: QrErrorCorrection
        image?: never
      }
    | {
        /** A symbol drawn elsewhere, shown on the same light plate, quiet zone and size. Replaces `value`. */
        image: QrCodeImage
        value?: never
        label?: never
        errorCorrection?: never
      }
  )

const DATA_IMAGE = /^data:image\/(?:png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/u
// One leading slash, then printable ASCII without a backslash: "//host" and "/\host" reach
// another origin, and a path with spaces or other characters arrives percent-encoded.
const SAME_ORIGIN_PATH = /^\/(?![/\\])[!-[\]-~]*$/u

/** Whether `src` is a QR image `QrCode` will show: an inline PNG or JPEG, or a same-origin path. */
const isQrImageSrc = (src: string): boolean => DATA_IMAGE.test(src) || SAME_ORIGIN_PATH.test(src)

/** The dark modules as one path, a horizontal run per rectangle, offset by the quiet zone. */
export const qrPath = (modules: readonly (readonly boolean[])[]): string => {
  const parts: string[] = []
  modules.forEach((row, y) => {
    for (let x = 0; x < row.length; ) {
      if (!row[x]) {
        x++
        continue
      }
      let end = x
      while (end < row.length && row[end]) end++
      parts.push(`M${x + QR_QUIET_ZONE} ${y + QR_QUIET_ZONE}h${end - x}v1h-${end - x}z`)
      x = end
    }
  })
  return parts.join('')
}

const escapeXml = (text: string) =>
  text.replace(/[&<>"]/gu, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char]!)

/**
 * The same symbol as a standalone SVG file, for an `<img>`, a download or a printed document that
 * cannot carry the design system's stylesheet. The white plate and black modules are drawn into the
 * file itself, since nothing styles it; `label` becomes its `<title>`.
 */
export const qrSvg = (
  value: string,
  options: { label: string; errorCorrection?: QrErrorCorrection },
): string => {
  const matrix = encodeQr(value, { errorCorrection: options.errorCorrection ?? 'M' })
  const side = matrix.size + QR_QUIET_ZONE * 2
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${side} ${side}" role="img" shape-rendering="crispEdges">` +
    `<title>${escapeXml(options.label)}</title>` +
    `<rect width="${side}" height="${side}" fill="#fff"/>` +
    `<path fill="#000" d="${qrPath(matrix.modules)}"/></svg>`
  )
}

/**
 * A QR code a phone can scan: a payment request, a link, a pairing code.
 *
 * The symbol is an SVG drawn on the server from `encodeQr`, so it prints, scales and needs no
 * script. It is always dark on a light plate with its quiet zone, in either theme, because
 * scanners need that contrast. The symbol is an image named by `label`; what it carries that a
 * person needs to read (the account, the amount) belongs in `caption`, never only in the code.
 *
 * When only a drawn image exists, as from a service that returns a QR picture and not its text,
 * pass `image` instead of `value`: it sits on the same plate, with the same quiet zone, caption and
 * size, named by its `alt`.
 */
export const QrCode = (props: QrCodeProps): TemplateResult => {
  const caption = props.caption ? (
    <figcaption data-ui="qr-code-caption" class="fd-qr-code-caption">
      {props.caption}
    </figcaption>
  ) : null
  const size = props.size ?? 'default'
  if (props.image) {
    const { src, alt } = props.image
    if (typeof alt !== 'string' || alt.trim() === '')
      throw new TypeError('QrCode image needs an alt that says what scanning it does')
    if (typeof src !== 'string' || !isQrImageSrc(src))
      throw new TypeError(
        'QrCode image src must be a data:image/png or data:image/jpeg base64 URL or a same-origin path',
      )
    return (
      <figure data-ui="qr-code" class="fd-qr-code" data-size={size}>
        <img
          data-ui="qr-code-symbol"
          class="fd-qr-code-symbol"
          data-source="image"
          src={src}
          alt={alt}
          decoding="async"
        />
        {caption}
      </figure>
    )
  }
  const matrix = encodeQr(props.value, { errorCorrection: props.errorCorrection ?? 'M' })
  const side = matrix.size + QR_QUIET_ZONE * 2
  return (
    <figure data-ui="qr-code" class="fd-qr-code" data-size={size}>
      <svg
        data-ui="qr-code-symbol"
        class="fd-qr-code-symbol"
        viewBox={`0 0 ${side} ${side}`}
        role="img"
        aria-label={props.label}
        focusable="false"
        shape-rendering="crispEdges"
        data-version={String(matrix.version)}
      >
        <path d={qrPath(matrix.modules)} />
      </svg>
      {caption}
    </figure>
  )
}
