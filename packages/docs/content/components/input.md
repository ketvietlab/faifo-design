---
title: "Text and number fields"
description: "Text, long text, search, exact numbers and money."
category: Data Entry
order: 2
sources:
  - forms/scalar-fields
  - runtime/number-entry
  - runtime/field-error
only:
  - TextField
  - TextArea
  - NumberField
  - MoneyField
  - SearchField
  - FieldIssue
  - ScalarFieldProps
  - ScalarFieldBase
  - TextFieldProps
  - TextAreaProps
  - NumberFieldProps
  - MoneyFieldProps
  - SearchFieldProps
  - formatLocaleNumber
  - numberControlValue
  - parseLocaleNumber
  - clearFieldError
  - showFieldError
specimens:
  - form-controls/scalar-fields
readme:
  - Number fields that take the locale of their form or page
  - Server field errors after a fetch submit
---
`TextField`, `TextArea`, `SearchField`, `NumberField` and `MoneyField` share one field contract:
label, help, error, disabled and read-only states. Numbers are typed and shown in the reader's
language and submitted as a plain decimal.

## When to use

- Use `NumberField` for a quantity and `MoneyField` for an amount with its currency; both keep exact
  decimals.
- Use `SearchField` for a query that filters what is on screen.
- Use `TextArea` when the value is more than one line.

## Notes

`showFieldError` and `clearFieldError` let a client island show a server refusal under the field
that caused it, exactly where `Field` renders its own `error`.
