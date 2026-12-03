---
title: "RecordForm"
description: "A native form described as data."
category: Data Entry
order: 11
sources:
  - patterns/record-form
specimens:
  - patterns/record-form
  - patterns/form-grid
  - patterns/form-grid-four-columns
  - patterns/record-form-groups
  - patterns/record-form-three-columns
  - patterns/record-form-submit-blocked
  - patterns/record-form-application-validation
readme:
  - Fields in the sections of a longer form
  - Full-page native drafts
---
`RecordForm` renders a native form from a list of fields: the application supplies translated
labels, values and errors, not markup. `FormGrid` lays out one group of fields and `FormActions`
draws the action row for a form whose `<form>` element belongs to the caller.

## When to use

- Use it for creating and editing one record.
- A group measures its own width: three peer fields per row in a wide container, one column on a
  phone.
- A domain prerequisite can disable submission while the fields and the error stay reachable.
- Pass `noValidate` when an application validator, such as a ketjs-view form session, owns
  validation on submit. Supply its feedback through field errors or the form’s `errors` prop.
