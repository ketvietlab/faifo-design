import 'faifo-design/styles.css'
import { startExample } from './example.js'

const root = document.getElementById('example-root')
if (!root) throw new Error('Missing example root.')
const dispose = startExample(root)
window.addEventListener('pagehide', (event) => {
  if (!event.persisted) dispose()
})
