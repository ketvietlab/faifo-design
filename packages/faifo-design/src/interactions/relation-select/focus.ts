type FocusTarget = { isConnected: boolean; focus(options?: { preventScroll?: boolean }): void }
type ActiveTarget = { isConnected: boolean }
// Preserve a consumer's deliberate focus move. A removed option/body focus
// instead returns to the connected field trigger without moving its scroll.
export const restoreRelationSelectionFocus = <Active extends ActiveTarget>(
  trigger: FocusTarget | null,
  active: Active | null,
  body: Active,
  popup: { contains(target: Active): boolean } | null,
): boolean => {
  if (!trigger?.isConnected) return false
  if (active && active !== body && active.isConnected && !popup?.contains(active)) return false
  trigger.focus({ preventScroll: true })
  return true
}

type ValidatedControl = { willValidate?: boolean; validity?: { valid: boolean } }
// The control a refused submit reports: the first invalid one of the form, in form order, the way
// the browser picks it. A control outside a form is its own.
export const firstInvalidControl = (control: { form: { elements: ArrayLike<unknown> } | null }): unknown => {
  if (!control.form) return control
  for (const element of Array.from(control.form.elements)) {
    const candidate = element as ValidatedControl
    if (candidate.willValidate && candidate.validity && !candidate.validity.valid) return element
  }
  return control
}
