---
title: "Checkbox, Radio, Select and Switch"
description: "Native choice controls that submit with the form."
category: Data Entry
order: 3
sources:
  - forms/scalar-fields
only:
  - Checkbox
  - CheckboxGroup
  - RadioGroup
  - Select
  - Switch
  - CheckboxProps
  - ChoiceGroupProps
  - SelectProps
  - SwitchProps
specimens:
  - form-controls/selection-controls
readme:
  - Option groups
---
`Checkbox`, `CheckboxGroup`, `RadioGroup`, `Select` and `Switch` are native controls with the design
system's geometry and states. They submit with an ordinary form and work without JavaScript.

## When to use

- Use a `Switch` for a setting that takes effect as a state (on or off). Use a `Checkbox` for
  agreement or for one of several independent options.
- Use `RadioGroup` when every option should be visible; use `Select` when the list is long and the
  options are familiar.
- For a list that needs search, use `Combobox`. For a related record, use `RelationPicker`.
