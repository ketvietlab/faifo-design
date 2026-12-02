// Applies the saved theme before the first paint; the header island owns the control.
try {
  const theme = localStorage.getItem('faifo-design-docs.theme')
  if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme
} catch {
  // Storage can be blocked. The stylesheet then follows the system preference.
}
