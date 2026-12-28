import { each, type RenderChild as JSXChild, type RenderResult as TemplateResult } from '../../renderer.ts'
import { ActionGroup, Button, LinkButton } from '../../primitives/actions.tsx'
import type { ActionVariant } from '../../primitives/actions.tsx'
import { Field } from '../../primitives/field.tsx'
import type { FieldProps } from '../../primitives/field.tsx'
import { Section, Stack } from '../../layouts/index.tsx'

export const HOOKS = ['record-form', 'form-errors', 'form-fields', 'form-grid', 'form-actions'] as const

export type RecordFormProps = {
  id?: string | null
  action: string
  method?: 'get' | 'post'
  /** Let an application validator handle submission instead of native constraint validation. */
  noValidate?: boolean
  fields: readonly FieldProps[]
  /** Peer groups in the same native form and save, inside its containing working Surface. */
  groups?: readonly { id: string; title: string; description?: string; fields: readonly FieldProps[] }[]
  /** Three peer fields on wide forms; narrow containers retain the single-column layout. */
  columns?: 2 | 3
  submitLabel: string
  submitVariant?: ActionVariant
  /** Keep the fields editable while validation or a domain prerequisite prevents submission. */
  submitDisabled?: boolean
  /** Opt a full-page native form into the host unsaved-draft guard. */
  unsavedPrompt?: string
  /** A refused submission still contains an unsaved draft on first render. */
  initialDraft?: boolean
  cancelHref?: string | null
  cancelLabel?: string | null
  errors?: readonly string[]
  hidden?: Record<string, string | readonly string[]>
  /** A GET filter form without a submit step: the runtime submits a choice at once and typed text after
   * a pause. The submit button stays only as a hidden default button, so Enter still applies at once. */
  applyOnInput?: boolean
  /**
   * The language numbers are typed and shown in throughout this form, for number and decimal fields that
   * name no `numberLocale`. Fields placed in the form from elsewhere take it with `locale="inherit"`.
   */
  numberLocale?: string
}

/** A number field takes the locale of its form unless it names one. */
const localized = (field: FieldProps, numberLocale: string | undefined): FieldProps =>
  numberLocale &&
  (field.type === 'number' || field.type === 'decimal') &&
  (!field.numberLocale || field.numberLocale === 'inherit')
    ? { ...field, numberLocale }
    : field

export type FormGridProps = {
  /** Fields of one group of a larger form; the `<form>` around the groups belongs to the caller. */
  items: readonly JSXChild[]
  /**
   * Three peer fields per row once the group itself is 52rem wide, as a default-size dialog is. Four
   * peer fields per row once the group is 64rem wide (three from 52rem, two below, one under 28rem),
   * for a run of short values such as codes, prices and measures.
   */
  columns?: 2 | 3 | 4
}

/**
 * The record form's field grid for one group of a form split into sections (a dialog's steps, a record's
 * groups). The group measures its own width, so a section of a dialog lays its fields out the way a record
 * form does without a record form around it.
 */
export const FormGrid = (props: FormGridProps): TemplateResult => (
  <div data-ui="form-fields" class="fd-form-fields">
    <div
      data-ui="form-grid"
      class="fd-form-grid"
      data-columns={props.columns === 3 || props.columns === 4 ? String(props.columns) : undefined}
    >
      {each(
        props.items.filter((item) => item !== null && item !== undefined && item !== false && item !== ''),
        (_, index) => index,
        // `each` requires a TemplateResult callback, so the fragment wraps each item.
        (item) => (
          <>{item}</>
        ),
      )}
    </div>
  </div>
)

export type FormActionsProps = {
  /** The form's commands, the one Enter submits first: a native form submits its first submit button. */
  actions: readonly JSXChild[]
  label?: string | null
}

/**
 * The record form's action row for a form whose `<form>` belongs to the caller, beside the groups that
 * `FormGrid` lays out: a multi-step form whose step needs Back as well as Continue, say. It draws the same
 * divider and alignment as `RecordForm`'s own row. Put the primary command first.
 */
export const FormActions = (props: FormActionsProps): TemplateResult => (
  <div data-ui="form-actions" class="fd-form-actions">
    <ActionGroup actions={props.actions} label={props.label} />
  </div>
)

export const RecordForm = (props: RecordFormProps): TemplateResult => (
  <form
    data-ui="record-form"
    class="fd-record-form"
    data-field-dependencies={
      [...props.fields, ...(props.groups ?? []).flatMap((group) => group.fields)].some(
        (field) => field.readOnlyWhen || field.hiddenWhen,
      )
        ? JSON.stringify(
            [...props.fields, ...(props.groups ?? []).flatMap((group) => group.fields)]
              .filter((field) => field.readOnlyWhen || field.hiddenWhen)
              .map(({ name, readOnlyWhen, hiddenWhen }) => ({ name, readOnlyWhen, hiddenWhen })),
          )
        : undefined
    }
    data-unsaved-prompt={props.unsavedPrompt}
    data-initial-draft={props.initialDraft ? 'true' : undefined}
    id={props.id ?? undefined}
    action={props.action}
    method={props.method ?? 'post'}
    novalidate={props.noValidate === true ? true : undefined}
    data-apply={props.applyOnInput ? 'input' : undefined}
    data-number-locale={props.numberLocale}
  >
    {Object.entries(props.hidden ?? {}).flatMap(([name, value]) =>
      (typeof value === 'string' ? [value] : value).map((item) => (
        <input type="hidden" name={name} value={item} />
      )),
    )}
    {!!props.errors?.length && (
      <ul data-ui="form-errors" class="fd-form-errors" role="alert">
        {each(
          props.errors,
          (error, index) => `${index}:${error}`,
          (error) => (
            <li>{error}</li>
          ),
        )}
      </ul>
    )}
    {props.fields.length > 0 && (
      <div data-ui="form-grid" class="fd-form-grid" data-columns={props.columns === 3 ? '3' : undefined}>
        {each(
          props.fields,
          (field) => field.id,
          (field) => (
            <Field {...localized(field, props.numberLocale)} />
          ),
        )}
      </div>
    )}
    {!!props.groups?.length && (
      <Stack
        divided
        items={props.groups.map((group) => (
          <Section
            id={group.id}
            title={group.title}
            description={group.description}
            body={
              <FormGrid
                columns={props.columns}
                items={group.fields.map((field) => <Field {...localized(field, props.numberLocale)} />)}
              />
            }
          />
        ))}
      />
    )}
    {props.applyOnInput && <button type="submit" hidden aria-label={props.submitLabel} />}
    {(!props.applyOnInput || !!props.cancelHref) && (
      <FormActions
        actions={[
          ...(props.applyOnInput
            ? []
            : [
                <Button
                  label={props.submitLabel}
                  variant={props.submitVariant ?? 'primary'}
                  type="submit"
                  disabled={props.submitDisabled}
                />,
              ]),
          ...(props.cancelHref
            ? [
                <LinkButton
                  label={props.cancelLabel ?? 'Cancel'}
                  href={props.cancelHref}
                  variant="tertiary"
                />,
              ]
            : []),
        ]}
      />
    )}
  </form>
)
