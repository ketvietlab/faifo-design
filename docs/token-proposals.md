# Token proposals

Requests for foundations that a [product UI kit](../skills/faifo-design/references/own-ui-kit.md)
needed and did not find. Each section is decided on its own. Nothing here is part of the
public token contract until it is accepted and added to `tokens.css`. Until then a kit uses
the stand-in and restyles nothing.

Checked against `faifo-design` 0.8.2 and the 0.7.1 tokens.

## 1. `--faifo-scrim`

- **Need:** the dimming colour behind a modal dialog or sheet, in both colour schemes.
- **Today:** there is no scrim token. Every kit that dims a page has to pick a colour and an
  opacity of its own.
- **Stand-in:** semantic tokens only, with the darker of the two in each scheme:

  ```css
  light-dark(
    color-mix(in srgb, var(--faifo-text-main) 40%, transparent),
    color-mix(in srgb, var(--faifo-page-bg) 60%, transparent)
  )
  ```

## 2. Touch density for controls

- **Need:** controls whose visible height is the touch size on a phone, such as
  `--faifo-control-height-touch` or a touch value of `data-density`.
- **Today:** below 768px `--faifo-control-height-sm` is 32px and `-md` is 36px.
  `--faifo-touch-target` (44px) describes a hit area, not a control height or a density.
- **Stand-in:** `--faifo-touch-target`, either as the height of the control or as an enlarged
  hit area around a smaller visible one.

## 3. Text size of inputs on a phone: no new token

- **Need:** 16px editable text below 768px, so that the browser does not zoom on focus.
- **Today:** `--faifo-input-font-size` already does this. It is `--faifo-text-sm` on wide
  screens and `1rem` below 768px, with `--faifo-input-line-height` beside it.
- **Proposal:** none. A kit uses the existing token and drops any literal `1rem`.

## 4. Soft tag colours

- **Need:** a tinted tag fill with a readable text colour for each tag tone
  (`--faifo-tag-soft-*` and its ink), for dense rows where solid fills are too heavy.
- **Today:** only `--faifo-tag-solid-*` with `--faifo-tag-solid-ink` exists.
- **Stand-in:** an outlined tag (`--faifo-panel-border`, `--faifo-text-main`) with a dot in
  `--faifo-tag-solid-*`.

## 5. Semantic status colours

- **Need:** `--faifo-status-*` text and background pairs for work states, with light and dark
  values.
- **Today:** five states (todo, progress, done, paused, overdue) exist only as
  `--faifo-ref-status-*`, with values made for dark surfaces. A sixth state has none.
- **Decide first:** which six states the design system should name.
- **Stand-in:** `--faifo-tag-solid-*` for the status mark, with a text label beside it.

## Icons

The set has no icon for these meanings. They are listed for the owner of the icon set; none
of them blocks a kit, which can use the nearest icon next to a text label.

| Meaning | Nearest today |
| --- | --- |
| List view | `iconMenu` |
| Column view | `iconLayoutGrid` |
| Timeline view | `iconHistory` |
| Flag, or priority level | `iconArrowUp` |
| Star | `iconPin` |
| Notification bell | `iconInbox` |
| Canvas tools: pointer, frame, text, shapes, pen, hand | `iconArrowUpRight`, `iconLayoutGrid`, `iconFileText`; none for the rest |
| Layer controls: hidden, unlocked | none |
