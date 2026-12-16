/** One filled path of a Porto Faifo symbol, drawn with `currentColor`. */
export type IconPath = { readonly d: string; readonly opacity?: string }

/**
 * The geometry of one icon at its three optical sizes, as exported one by one from
 * `faifo-design/icons` (`iconPlus`, `iconArrowDown`, ...). Pass it to `Icon` as `icon`.
 */
export type IconData = {
  readonly 16: readonly IconPath[]
  readonly 20: readonly IconPath[]
  readonly 24: readonly IconPath[]
}
