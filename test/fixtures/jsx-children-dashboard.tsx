import type { JSXChild } from '@faifoapp/ketjs-view'
import { Grid, Page, Section, Stack, Surface } from 'faifo-design'

export function dashboardWithChildren(legacy: boolean, control: JSXChild, visible = false) {
  const notices = ['North & central', '<East>'].map((region) => <p>{region}</p>)
  const grid = legacy ? (
    <Grid
      columns={2}
      mobileColumns={1}
      gap="compact"
      items={[...notices, visible && <p>Hidden</p>, 0, '<West>']}
    />
  ) : (
    <Grid columns={2} mobileColumns={1} gap="compact">
      {notices}
      {visible && <p>Hidden</p>}
      {0}
      {'<West>'}
    </Grid>
  )
  const section = { title: 'Regions', id: 'regions', actions: <a href="#report">View report</a> }
  const group = legacy ? <Section {...section} body={grid} /> : <Section {...section}>{grid}</Section>
  const stack = legacy ? (
    <Stack divided gap={{ desktop: 'loose', mobile: 'tight' }} items={[group, control]} />
  ) : (
    <Stack divided gap={{ desktop: 'loose', mobile: 'tight' }}>
      {group}
      {control}
    </Stack>
  )
  const surface = {
    title: 'Operations',
    description: 'Regional activity',
    actions: <a href="#log">View log</a>,
  }
  const panel = legacy ? <Surface {...surface} body={stack} /> : <Surface {...surface}>{stack}</Surface>
  const page = { title: 'Daily overview', meta: 'Daily report', actions: <a href="#export">Export</a> }
  return legacy ? <Page {...page} body={panel} /> : <Page {...page}>{panel}</Page>
}
