import type { RenderChild as JSXChild } from '../renderer.ts'

export type BodySlot = { body: JSXChild; children?: undefined } | { body?: undefined; children: JSXChild }
