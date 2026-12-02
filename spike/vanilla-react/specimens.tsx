import { ContentCard } from '../../packages/faifo-design/src/layouts/layout/index.tsx'
import { Button } from '../../packages/faifo-design/src/primitives/actions/index.tsx'
import { Field } from '../../packages/faifo-design/src/primitives/field/index.tsx'

export const specimens = {
  Button: () => <Button label="Save & close" type="submit" formNoValidate disabled />,
  Field: () => (
    <Field
      id="status"
      name="status"
      type="select"
      label="Status"
      value="ready"
      placeholder="Choose a status"
      required
      help="Used for planning."
      options={[
        { value: 'draft', label: 'Draft' },
        { value: 'ready', label: 'Ready' },
      ]}
    />
  ),
  Card: () => (
    <ContentCard
      title="Desk & lamp"
      href="/catalogue/desk"
      selected
      media={<img src="/desk.png" alt="Desk" />}
      body={
        <span class="details" tabindex="0" style="font-weight: 600; --fixture-width: 2rem;">
          In stock
        </span>
      }
    />
  ),
}
