---
title: "Typography"
description: "Text roles, inline code and bounded code blocks."
category: General
order: 3
sources:
  - primitives/status
only:
  - Text
  - TextProps
  - TextVariant
  - Code
  - CodeBlock
specimens:
  - status/typography-icons
  - status/code-block
  - status/type-scale-large
readme:
  - A larger type scale
  - Code blocks
---
`Text` applies a typography role (`headingLg`, `bodyMd`, `bodySm`…) independently of the element it
renders, so a visual heading can be an `h3` in one place and a `p` in another without changing its
look. `Code` marks an exact machine value inline; `CodeBlock` holds multi-line machine text that
keeps its whitespace and scrolls inside a bounded height.

## When to use

- Choose the role by what the text does in the component, then choose the element (`as`) by the
  document outline.
- Do not set font sizes or weights in application CSS. A component that owns text already names its
  role.
- Use `Code` for identifiers, references and values a person may copy exactly. Use `CodeBlock` for a
  request body, a response or a command.
