// Registers every icon under its name, so `<Icon name="plus">` and string `icon` props keep working.
// Import it once, for its side effect: `import 'faifo-design/icons/legacy'`. It puts every icon in
// the bundle; to stay small, pass icon data from `faifo-design/icons` or `registerIcons` the names
// you use.
import { registerIcons } from '../primitives/icon/index.tsx'
import { portoFaifoSymbols } from '../primitives/icon/porto-faifo.generated.ts'

registerIcons(portoFaifoSymbols)
