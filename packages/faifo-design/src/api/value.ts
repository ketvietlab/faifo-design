const customProperty = /^--[\w-]+/
const mathFunction = /^(?:calc|min|max|clamp|round|mod|rem)\($/
const mathOperator = /(?<=[\d%)]|\d[a-z]+)([+-])(?=(?:\d|\.\d|(?:var|env|calc|min|max|clamp)\())/iy

// Decode one CSS value while keeping delimiters inside strings or balanced functions.
// The class grammar cannot introduce another declaration, rule, or HTML end tag.
export function decodeValue(input: string, allowComparison = false): string | null {
  const unsafe = allowComparison ? /[{}]|<(?![=_\d])/ : /[<{}]/
  if (!input || unsafe.test(input) || input.includes('/*')) return null
  const stack: { close: string; url: boolean; math: boolean }[] = []
  let quote = ''
  let value = ''
  for (let i = 0; i < input.length; i += 1) {
    const char = input[i]
    const next = input[i + 1]
    if (char === '\\') {
      if (!next) return null
      value += next === '_' ? '_' : char + next
      i += 1
      continue
    }
    const parent = stack.at(-1)
    if (quote) {
      if (char === quote) quote = ''
    } else if (char === '"' || char === "'") {
      quote = char
    } else if (char === '(' || char === '[') {
      const opener = input
        .slice(0, i + 1)
        .match(/[a-z-]+\($/i)?.[0]
        .toLowerCase()
      stack.push({
        close: char === '(' ? ')' : ']',
        url: parent?.url === true || opener === 'url(',
        math: opener ? mathFunction.test(opener) : parent?.math === true,
      })
    } else if (char === ')' || char === ']') {
      if (stack.pop()?.close !== char) return null
    } else if (char === ';' || char === '!') {
      return null
    }

    if (!quote && input.startsWith('--', i) && /var\(\s*$/i.test(value)) {
      const name = customProperty.exec(input.slice(i))?.[0]
      if (name) {
        value += name
        i += name.length - 1
        continue
      }
    }
    if (!quote && parent?.math && (char === '+' || char === '-')) {
      mathOperator.lastIndex = i
      if (mathOperator.test(input)) {
        value += ` ${char} `
        continue
      }
    }
    value += char === '_' && !parent?.url ? ' ' : char
  }
  if (quote || stack.length) return null
  return value.trim() || null
}

// A separator in a CSS function, bracket expression, string or escape is data.
export function splitOutside(input: string, separator: string): string[] | null {
  const stack: string[] = []
  const parts: string[] = []
  let quote = ''
  let start = 0
  for (let i = 0; i < input.length; i += 1) {
    const char = input[i]
    if (char === '\\') {
      if (++i === input.length) return null
    } else if (quote) {
      if (char === quote) quote = ''
    } else if (char === '"' || char === "'") {
      quote = char
    } else if (char === '[' || char === '(') {
      stack.push(char === '[' ? ']' : ')')
    } else if (char === ']' || char === ')') {
      if (stack.pop() !== char) return null
    } else if (char === separator && !stack.length) {
      parts.push(input.slice(start, i))
      start = i + 1
    }
  }
  return quote || stack.length ? null : [...parts, input.slice(start)]
}

export function bracketValue(input: string, allowComparison = false): string | null {
  return /^\[.+\]$/.test(input) ? decodeValue(input.slice(1, -1), allowComparison) : null
}

export function customValue(input: string): string | null {
  const property = /^\((--[\w-]+)\)$/.exec(input)?.[1]
  return property ? `var(${property})` : bracketValue(input)
}
