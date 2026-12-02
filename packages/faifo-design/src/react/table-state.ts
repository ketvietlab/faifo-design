// FaifoTable shares its view with a stateful island. React's markup entry only
// reads the server snapshot and never attaches the island's reactive observers.
export function signal<Value>(initial: Value) {
  let value = initial
  return Object.assign(() => value, {
    set(next: Value) {
      value = next
    },
  })
}

export function effect(): never {
  throw new Error('The table island must be mounted through the ketjs-view entry.')
}
