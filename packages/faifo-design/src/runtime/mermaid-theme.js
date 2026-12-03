// @ts-check
/** @typedef {{background:string,surface:string,text:string,muted:string,line:string,accent:string,accentSoft:string,positive:string,positiveSoft:string,warning:string,warningSoft:string,danger:string,dangerSoft:string,fontFamily:string,dark:boolean}} MermaidPalette */

/** The built-in Mermaid themes with Faifo semantic node styles. Callers supply resolved token colors as hex. @param {MermaidPalette} p */
export const createMermaidTheme = (p) => ({
  theme: p.dark ? /** @type {const} */ ('redux-dark-color') : /** @type {const} */ ('redux-color'),
  startOnLoad: false,
  securityLevel: /** @type {const} */ ('strict'),
  suppressErrorRendering: true,
  htmlLabels: false,
  maxTextSize: 30000,
  maxEdges: 300,
  secure: [
    'secure',
    'securityLevel',
    'startOnLoad',
    'theme',
    'themeVariables',
    'themeCSS',
    'look',
    'htmlLabels',
    'flowchart',
    'layout',
    'sequence',
    'state',
    'class',
    'er',
    'pie',
    'gantt',
    'gitGraph',
    'journey',
  ],
  themeCSS: `
    .edgeLabel rect { opacity: 1; }
    .node.faifo-accent rect, .node.faifo-accent polygon, .node.faifo-accent circle, .node.faifo-accent path { fill: ${p.accentSoft}; stroke: ${p.accent}; }
    .node.faifo-positive rect, .node.faifo-positive polygon, .node.faifo-positive circle, .node.faifo-positive path { fill: ${p.positiveSoft}; stroke: ${p.positive}; }
    .node.faifo-warning rect, .node.faifo-warning polygon, .node.faifo-warning circle, .node.faifo-warning path { fill: ${p.warningSoft}; stroke: ${p.warning}; }
    .node.faifo-danger rect, .node.faifo-danger polygon, .node.faifo-danger circle, .node.faifo-danger path { fill: ${p.dangerSoft}; stroke: ${p.danger}; }
    .node.faifo-decision rect, .node.faifo-decision polygon, .node.faifo-decision path { fill: ${p.warningSoft}; stroke: ${p.warning}; stroke-dasharray: 3 3; }
  `,
})

/** Resolve light-dark(), aliases and alpha colors through the browser, then flatten to hex. @param {HTMLElement} element */
export const readMermaidPalette = (element) => {
  const probe = element.ownerDocument.createElement('span')
  probe.hidden = true
  element.append(probe)
  /** @param {string} token @param {number[]} [background] */
  const rgb = (token, background = [255, 255, 255]) => {
    probe.style.color = `var(${token})`
    const values = (getComputedStyle(probe).color.match(/[\d.]+/g) ?? []).map(Number)
    const alpha = values[3] ?? 1
    return background.map((base, index) => Math.round((values[index] ?? base) * alpha + base * (1 - alpha)))
  }
  const base = rgb('--faifo-panel-bg')
  /** @param {string} token */
  const hex = (token) =>
    `#${rgb(token, base)
      .map((value) => value.toString(16).padStart(2, '0'))
      .join('')}`
  const palette = {
    background: hex('--faifo-panel-bg'),
    surface: hex('--faifo-panel-bg-subtle'),
    text: hex('--faifo-text-main'),
    muted: hex('--faifo-text-secondary'),
    line: hex('--faifo-text-muted'),
    accent: hex('--faifo-color-accent'),
    accentSoft: hex('--faifo-color-accent-soft'),
    positive: hex('--faifo-positive'),
    positiveSoft: hex('--faifo-positive-bg'),
    warning: hex('--faifo-warning'),
    warningSoft: hex('--faifo-warning-bg'),
    danger: hex('--faifo-danger'),
    dangerSoft: hex('--faifo-danger-bg'),
    fontFamily: getComputedStyle(element).getPropertyValue('--faifo-font-sans').trim(),
    dark: base[0] < 128,
  }
  probe.remove()
  return palette
}

/** Keep content from overriding the ecosystem presentation/security contract. @param {string} source */
export const hasMermaidOverrides = (source) =>
  /^\s*---/u.test(source) || /%%\s*\{|^\s*(?:style|classDef|linkStyle|click)\s/imu.test(source)
