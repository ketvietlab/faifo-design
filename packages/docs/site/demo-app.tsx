// A small sales application built only from the public package: the application the
// home page shows in a frame. It is static like the rest of the site, so every link
// leads to a page that was built, and the list filters are pages of their own.
import type { JSXChild, TemplateResult } from '@faifoapp/ketjs-view'
import { definePage, island, type PageDefinition } from '@faifoapp/ketjs-view-tools'
import {
  ActionGroup,
  ActivityTimeline,
  AppBrand,
  AppNavigation,
  AppShell,
  AppTopbar,
  Badge,
  Button,
  DashboardPage,
  DataTable,
  DescriptionList,
  Grid,
  Icon,
  LinkButton,
  ListChrome,
  ListPage,
  Metric,
  NavigationToggle,
  Person,
  Pipeline,
  RecordPage,
  Stack,
  StagePath,
  Surface,
} from 'faifo-design'
import demoRuntime, { SAMPLE_COMMAND } from './demo-runtime.tsx'
import {
  iconCalculator,
  iconFileText,
  iconHotel,
  iconInbox,
  iconLayoutDashboard,
  iconPlus,
  iconReceipt,
  iconShoppingBag,
  iconUsers,
} from 'faifo-design/icons'

/** Where the application lives on the site. */
export const DEMO_ROOT = '/demo/'
/** The screen the home page opens the application on. */
export const DEMO_START = `${DEMO_ROOT}orders/`

type Stage = 'quotation' | 'confirmed' | 'delivery' | 'invoiced'
type State = 'Ready' | 'Review' | 'Blocked'
type Line = { product: string; quantity: number; price: number }
type Order = {
  id: string
  customer: string
  city: string
  owner: string
  date: string
  dateLabel: string
  stage: Stage
  state: State
  note: string
  lines: readonly Line[]
}

const orders: readonly Order[] = [
  {
    id: 'SO-1042',
    customer: 'Brightside Trading Co.',
    city: 'Rotterdam',
    owner: 'Maya Lindqvist',
    date: '2026-12-02',
    dateLabel: '2 Dec 2026',
    stage: 'delivery',
    state: 'Ready',
    note: 'Deliver before the weekend; the receiving dock closes at 16:00.',
    lines: [
      { product: 'Oak desk, 1.6 m', quantity: 6, price: 245 },
      { product: 'Ergonomic mesh chair', quantity: 6, price: 115 },
    ],
  },
  {
    id: 'SO-1041',
    customer: 'Harbour Street Hotel',
    city: 'Lisbon',
    owner: 'Daniel Okafor',
    date: '2026-12-02',
    dateLabel: '2 Dec 2026',
    stage: 'confirmed',
    state: 'Review',
    note: 'The customer asked for a second quotation with linen included.',
    lines: [
      { product: 'Glazed ceramic table lamp', quantity: 16, price: 32.5 },
      { product: 'Linen curtain panel', quantity: 8, price: 20 },
    ],
  },
  {
    id: 'SO-1039',
    customer: 'Alex Morgan',
    city: 'Ghent',
    owner: 'Maya Lindqvist',
    date: '2026-12-01',
    dateLabel: '1 Dec 2026',
    stage: 'confirmed',
    state: 'Blocked',
    note: 'Payment terms exceed the credit limit of the account.',
    lines: [{ product: 'Five-shelf bookcase', quantity: 2, price: 107.5 }],
  },
  {
    id: 'SO-1038',
    customer: 'Lantern Books',
    city: 'Lyon',
    owner: 'Priya Nair',
    date: '2026-12-01',
    dateLabel: '1 Dec 2026',
    stage: 'invoiced',
    state: 'Ready',
    note: 'Repeat order; same delivery address as the last one.',
    lines: [
      { product: 'Five-shelf bookcase', quantity: 12, price: 107.5 },
      { product: 'Clip-on reading lamp', quantity: 24, price: 18.5 },
    ],
  },
  {
    id: 'SO-1037',
    customer: 'Riverside Café',
    city: 'Lisbon',
    owner: 'Daniel Okafor',
    date: '2026-11-30',
    dateLabel: '30 Nov 2026',
    stage: 'delivery',
    state: 'Ready',
    note: 'Deliver through the back entrance on the river side.',
    lines: [
      { product: 'Round stone-top table, 70 cm', quantity: 10, price: 138 },
      { product: 'Hand-woven rattan chair', quantity: 30, price: 64 },
    ],
  },
  {
    id: 'SO-1036',
    customer: 'Kiln & Clay Studio',
    city: 'Lisbon',
    owner: 'Priya Nair',
    date: '2026-11-29',
    dateLabel: '29 Nov 2026',
    stage: 'quotation',
    state: 'Review',
    note: 'Waiting for the customer to choose between two finishes.',
    lines: [{ product: 'Powder-coated steel display shelf', quantity: 9, price: 212 }],
  },
  {
    id: 'SO-1035',
    customer: 'Maple Grove Nursery School',
    city: 'Rotterdam',
    owner: 'Maya Lindqvist',
    date: '2026-11-28',
    dateLabel: '28 Nov 2026',
    stage: 'invoiced',
    state: 'Ready',
    note: 'Invoice the school board, not the branch.',
    lines: [
      { product: 'Low pupil desk', quantity: 40, price: 42 },
      { product: 'Moulded colour chair', quantity: 80, price: 13.5 },
    ],
  },
  {
    id: 'SO-1034',
    customer: 'Silk Road Textiles',
    city: 'Seville',
    owner: 'Daniel Okafor',
    date: '2026-11-27',
    dateLabel: '27 Nov 2026',
    stage: 'confirmed',
    state: 'Blocked',
    note: 'Two items are out of stock until the next shipment arrives.',
    lines: [
      { product: 'Glass display cabinet', quantity: 4, price: 365 },
      { product: 'Wooden mannequin', quantity: 6, price: 89 },
    ],
  },
  {
    id: 'SO-1033',
    customer: 'Orchard House Guesthouse',
    city: 'Lisbon',
    owner: 'Priya Nair',
    date: '2026-11-26',
    dateLabel: '26 Nov 2026',
    stage: 'delivery',
    state: 'Ready',
    note: 'Assembly on site is included in the price.',
    lines: [
      { product: 'Acacia bed frame, 1.8 m', quantity: 5, price: 420 },
      { product: 'Bedside cabinet', quantity: 10, price: 76 },
    ],
  },
  {
    id: 'SO-1032',
    customer: 'Meridian Law Office',
    city: 'Rotterdam',
    owner: 'Maya Lindqvist',
    date: '2026-11-25',
    dateLabel: '25 Nov 2026',
    stage: 'quotation',
    state: 'Review',
    note: 'The quotation expires at the end of the month.',
    lines: [
      { product: 'Twelve-seat meeting table', quantity: 1, price: 1850 },
      { product: 'Leather meeting chair', quantity: 12, price: 230 },
    ],
  },
  {
    id: 'SO-1031',
    customer: 'Sunrise Bakery',
    city: 'Bergen',
    owner: 'Daniel Okafor',
    date: '2026-11-24',
    dateLabel: '24 Nov 2026',
    stage: 'invoiced',
    state: 'Ready',
    note: 'Paid in full on delivery.',
    lines: [{ product: 'Lit pastry display case', quantity: 2, price: 690 }],
  },
  {
    id: 'SO-1030',
    customer: 'Goodcare Clinic',
    city: 'Rotterdam',
    owner: 'Priya Nair',
    date: '2026-11-23',
    dateLabel: '23 Nov 2026',
    stage: 'delivery',
    state: 'Ready',
    note: 'Deliver outside consulting hours.',
    lines: [
      { product: 'Three-seat waiting bench', quantity: 8, price: 195 },
      { product: 'L-shaped reception desk', quantity: 1, price: 1240 },
    ],
  },
]

const stages: readonly { id: Stage; label: string }[] = [
  { id: 'quotation', label: 'Quotation' },
  { id: 'confirmed', label: 'Confirmed' },
  { id: 'delivery', label: 'Delivery' },
  { id: 'invoiced', label: 'Invoiced' },
]

/** What the person working an order does next, by where the order stands. */
const nextStep: Readonly<Record<Stage, string>> = {
  quotation: 'Confirm order',
  confirmed: 'Schedule delivery',
  delivery: 'Create invoice',
  invoiced: 'Print invoice',
}

const number = new Intl.NumberFormat('en-US')
const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const money = (amount: number) => currency.format(amount)
const totalOf = (order: Order) => order.lines.reduce((sum, line) => sum + line.quantity * line.price, 0)
const toneOf = (state: State) =>
  state === 'Ready' ? ('positive' as const) : state === 'Review' ? ('warning' as const) : ('danger' as const)
const orderRoute = (order: Order) => `${DEMO_ROOT}orders/${order.id.toLowerCase()}/`
const ordersIn = (state: State | null) => (state ? orders.filter((order) => order.state === state) : orders)

const facets = [
  { id: 'all', label: 'All', state: null, route: `${DEMO_ROOT}orders/` },
  { id: 'ready', label: 'Ready', state: 'Ready', route: `${DEMO_ROOT}orders/ready/` },
  { id: 'review', label: 'Review', state: 'Review', route: `${DEMO_ROOT}orders/review/` },
  { id: 'blocked', label: 'Blocked', state: 'Blocked', route: `${DEMO_ROOT}orders/blocked/` },
] as const

type Customer = { name: string; city: string; owner: string; orders: number; revenue: number }
const customers: readonly Customer[] = [...new Set(orders.map((order) => order.customer))].map((name) => {
  const theirs = orders.filter((order) => order.customer === name)
  const first = theirs[0] as Order
  return {
    name,
    city: first.city,
    owner: first.owner,
    orders: theirs.length,
    revenue: theirs.reduce((sum, order) => sum + totalOf(order), 0),
  }
})

type Screen = 'overview' | 'orders' | 'customers'

const Frame = (props: { screen: Screen; main: JSXChild }): TemplateResult => (
  <div class="demo-app" data-faifo-design="">
    <AppShell
      applications={{
        label: 'Applications',
        activeId: 'sales',
        items: [
          { id: 'sales', label: 'Sales', href: DEMO_ROOT, icon: iconShoppingBag },
          { id: 'stay', label: 'Stay', icon: iconHotel, unavailableLabel: 'Not part of this demo' },
          {
            id: 'accounting',
            label: 'Accounting',
            icon: iconCalculator,
            unavailableLabel: 'Not part of this demo',
          },
        ],
      }}
      location={
        <AppTopbar
          location={<span>Faifo Trading · Harbour branch</span>}
          navigation={<NavigationToggle controls="demo-navigation-drawer" label="Open navigation" />}
          search={{
            id: 'demo-global-search',
            action: DEMO_START,
            triggerLabel: 'Search orders',
            closeLabel: 'Close',
            label: 'Search orders',
            placeholder: 'Order, customer or city…',
            submitLabel: 'Search',
          }}
        />
      }
      sidebar={
        <AppNavigation
          id="demo-navigation"
          // The top bar carries the control that opens the menu on a phone.
          externalTrigger
          label="Sales"
          identity={<AppBrand label="Sales" href={DEMO_ROOT} />}
          context="Faifo Trading"
          menuLabel="Sales menu"
          tools={{
            searchLabel: 'Search menu',
            searchPlaceholder: 'Find a function…',
            emptyLabel: 'No matching function.',
            collapseLabel: 'Collapse menu',
          }}
          groups={[
            {
              id: 'demo-work',
              label: 'Work',
              items: [
                {
                  id: 'demo-overview',
                  label: 'Overview',
                  href: DEMO_ROOT,
                  leading: <Icon icon={iconLayoutDashboard} />,
                  active: props.screen === 'overview',
                },
                {
                  id: 'demo-orders',
                  label: 'Sales orders',
                  href: DEMO_START,
                  leading: <Icon icon={iconReceipt} />,
                  active: props.screen === 'orders',
                  count: orders.length,
                },
                {
                  id: 'demo-customers',
                  label: 'Customers',
                  href: `${DEMO_ROOT}customers/`,
                  leading: <Icon icon={iconUsers} />,
                  active: props.screen === 'customers',
                  count: customers.length,
                },
              ],
            },
            {
              id: 'demo-follow-up',
              label: 'Follow up',
              items: [
                {
                  id: 'demo-review',
                  label: 'Waiting for review',
                  href: `${DEMO_ROOT}orders/review/`,
                  leading: <Icon icon={iconFileText} />,
                  count: ordersIn('Review').length,
                },
                {
                  id: 'demo-blocked',
                  label: 'Blocked',
                  href: `${DEMO_ROOT}orders/blocked/`,
                  leading: <Icon icon={iconInbox} />,
                  count: ordersIn('Blocked').length,
                },
              ],
            },
          ]}
          footer="Signed in · Maya Lindqvist"
        />
      }
      main={props.main}
    />
    {island('demo-app', demoRuntime, {}, { key: [] })}
  </div>
)

const OrdersTable = (props: { rows: readonly Order[]; title?: string; label?: string }): TemplateResult => (
  <DataTable
    title={props.title}
    label={props.label}
    rows={props.rows}
    id={(order) => order.id}
    rowHref={orderRoute}
    responsive="stack"
    emptyTitle="No orders"
    emptyMessage="No order is in this state."
    columns={[
      { key: 'id', label: 'Order', cell: (order) => order.id, priority: 'primary', kind: 'identifier' },
      { key: 'customer', label: 'Customer', cell: (order) => order.customer },
      { key: 'city', label: 'City', cell: (order) => order.city },
      { key: 'owner', label: 'Salesperson', cell: (order) => order.owner, kind: 'person' },
      { key: 'date', label: 'Ordered', cell: (order) => order.dateLabel, kind: 'date' },
      {
        key: 'total',
        label: 'Total',
        cell: (order) => money(totalOf(order)),
        align: 'end',
        kind: 'currency',
      },
      {
        key: 'state',
        label: 'State',
        cell: (order) => <Badge label={order.state} tone={toneOf(order.state)} />,
        kind: 'status',
      },
    ]}
  />
)

const overview = (): TemplateResult => {
  const confirmed = orders.filter((order) => order.stage !== 'quotation')
  const toInvoice = orders.filter((order) => order.stage === 'delivery')
  return (
    <Frame
      screen="overview"
      main={
        <DashboardPage
          variant="operational"
          context="Sales / Overview"
          eyebrow="Harbour branch"
          title="Sales overview"
          actions={<LinkButton label="All orders" href={DEMO_START} variant="primary" />}
          body={
            <Stack
              gap="loose"
              items={[
                <Grid
                  columns={4}
                  items={[
                    <Metric
                      label="Orders this fortnight"
                      value={orders.length}
                      detail={`${ordersIn('Ready').length} ready to move on`}
                      change={{ label: '18% more than the last', direction: 'up', tone: 'positive' }}
                    />,
                    <Metric
                      label="Confirmed revenue"
                      value={money(confirmed.reduce((sum, order) => sum + totalOf(order), 0))}
                      detail={`${confirmed.length} orders`}
                      tone="positive"
                    />,
                    <Metric
                      label="To invoice"
                      value={toInvoice.length}
                      detail={money(toInvoice.reduce((sum, order) => sum + totalOf(order), 0))}
                      tone="info"
                      href={`${DEMO_ROOT}orders/ready/`}
                    />,
                    <Metric
                      label="Blocked"
                      value={ordersIn('Blocked').length}
                      detail="Need a decision"
                      tone="danger"
                      href={`${DEMO_ROOT}orders/blocked/`}
                    />,
                  ]}
                />,
                <Surface
                  title="Order pipeline"
                  description="Where the orders of the fortnight stand."
                  body={
                    <Pipeline
                      label="Order pipeline"
                      steps={stages.map((stage, index) => ({
                        id: stage.id,
                        label: stage.label,
                        value: orders.filter((order) => order.stage === stage.id).length,
                        tone: (['neutral', 'info', 'warning', 'positive'] as const)[index],
                      }))}
                    />
                  }
                />,
                <OrdersTable
                  title="Needs attention"
                  rows={orders.filter((order) => order.state !== 'Ready')}
                />,
              ]}
            />
          }
        />
      }
    />
  )
}

const ordersList = (facet: (typeof facets)[number]): TemplateResult => {
  const rows = ordersIn(facet.state)
  return (
    <Frame
      screen="orders"
      main={
        <ListPage
          variant="operational"
          context="Sales / Sales orders"
          title="Sales orders"
          headerActions={
            <Button
              label="Create order"
              variant="primary"
              icon={iconPlus}
              name={SAMPLE_COMMAND}
              value="In an application, Create order opens a new order. Nothing is saved here."
            />
          }
          controls={
            <ListChrome
              search={{
                id: 'demo-orders-query',
                action: facet.route,
                placeholder: 'Search orders',
                label: 'Search orders',
              }}
              facets={facets.map((item) => ({
                id: item.id,
                label: item.label,
                href: item.route,
                active: item.id === facet.id,
                count: ordersIn(item.state).length,
              }))}
              pager={{
                summary: `${rows.length} of ${orders.length} orders`,
                previousHref: null,
                nextHref: null,
              }}
            />
          }
          body={<OrdersTable rows={rows} label="Sales orders" />}
        />
      }
    />
  )
}

const orderRecord = (order: Order): TemplateResult => {
  const reached = stages.findIndex((stage) => stage.id === order.stage)
  const total = totalOf(order)
  return (
    <Frame
      screen="orders"
      main={
        <RecordPage
          variant="operational"
          context={`Sales / Sales orders / ${order.id}`}
          title={order.id}
          status={<Badge label={order.state} tone={toneOf(order.state)} />}
          actions={
            <ActionGroup
              actions={[
                <Button
                  label={nextStep[order.stage]}
                  variant="primary"
                  size="compact"
                  name={SAMPLE_COMMAND}
                  value={`In an application, ${nextStep[order.stage]} moves ${order.id} to its next stage. Nothing is saved here.`}
                />,
                <LinkButton label="Back to orders" href={DEMO_START} variant="tertiary" size="compact" />,
              ]}
            />
          }
          path={
            <StagePath
              label="Order progress"
              completeLabel="complete"
              steps={stages.map((stage, index) => ({
                id: stage.id,
                label: stage.label,
                state: index < reached ? 'complete' : index === reached ? 'current' : 'upcoming',
              }))}
            />
          }
          body={
            <Stack
              items={[
                <Surface
                  title="Order"
                  body={
                    <DescriptionList
                      label="Order"
                      columns={3}
                      items={[
                        { id: 'customer', label: 'Customer', value: order.customer },
                        { id: 'city', label: 'Deliver to', value: order.city },
                        { id: 'date', label: 'Ordered', value: order.dateLabel },
                        { id: 'terms', label: 'Payment terms', value: '30 days net' },
                        { id: 'warehouse', label: 'Warehouse', value: 'Harbour' },
                        { id: 'note', label: 'Note', value: order.note },
                      ]}
                    />
                  }
                />,
                <DataTable
                  title="Order lines"
                  rows={order.lines}
                  id={(line) => line.product}
                  responsive="stack"
                  columns={[
                    { key: 'product', label: 'Product', cell: (line) => line.product, priority: 'primary' },
                    {
                      key: 'quantity',
                      label: 'Quantity',
                      cell: (line) => number.format(line.quantity),
                      align: 'end',
                      kind: 'number',
                    },
                    {
                      key: 'price',
                      label: 'Unit price',
                      cell: (line) => money(line.price),
                      align: 'end',
                      kind: 'currency',
                    },
                    {
                      key: 'amount',
                      label: 'Amount',
                      cell: (line) => money(line.quantity * line.price),
                      align: 'end',
                      kind: 'currency',
                    },
                  ]}
                />,
              ]}
            />
          }
          asideLabel="Order summary"
          aside={
            <Stack
              items={[
                <Metric
                  label="Total"
                  value={money(total)}
                  detail={`${order.lines.length} ${order.lines.length === 1 ? 'line' : 'lines'} · 30 days net`}
                />,
                <Surface title="Salesperson" body={<Person name={order.owner} detail="Harbour branch" />} />,
                <Surface
                  title="Activity"
                  body={
                    <ActivityTimeline
                      label="Order activity"
                      items={[
                        {
                          id: 'created',
                          actor: order.owner,
                          action: 'created the quotation',
                          datetime: `${order.date}T08:40`,
                          timeLabel: `${order.dateLabel} 08:40`,
                        },
                        ...(reached > 0
                          ? [
                              {
                                id: 'confirmed',
                                actor: order.customer,
                                action: 'confirmed the order',
                                datetime: `${order.date}T10:15`,
                                timeLabel: `${order.dateLabel} 10:15`,
                              },
                            ]
                          : []),
                        ...(order.state === 'Ready'
                          ? []
                          : [
                              {
                                id: 'held',
                                actor: 'System',
                                action:
                                  order.state === 'Blocked' ? 'put the order on hold' : 'asked for a review',
                                datetime: `${order.date}T11:02`,
                                timeLabel: `${order.dateLabel} 11:02`,
                                detail: order.note,
                              },
                            ]),
                      ]}
                    />
                  }
                />,
              ]}
            />
          }
        />
      }
    />
  )
}

const customersList = (): TemplateResult => (
  <Frame
    screen="customers"
    main={
      <ListPage
        variant="operational"
        context="Sales / Customers"
        title="Customers"
        headerActions={
          <Button
            label="Add customer"
            variant="primary"
            icon={iconPlus}
            name={SAMPLE_COMMAND}
            value="In an application, Add customer opens a new customer record. Nothing is saved here."
          />
        }
        controls={
          <ListChrome
            search={{
              id: 'demo-customers-query',
              action: `${DEMO_ROOT}customers/`,
              placeholder: 'Search customers',
              label: 'Search customers',
            }}
            pager={{ summary: `${customers.length} customers`, previousHref: null, nextHref: null }}
          />
        }
        body={
          <DataTable
            label="Customers"
            rows={customers}
            id={(customer) => customer.name}
            responsive="stack"
            columns={[
              { key: 'name', label: 'Customer', cell: (customer) => customer.name, priority: 'primary' },
              { key: 'city', label: 'City', cell: (customer) => customer.city },
              { key: 'owner', label: 'Salesperson', cell: (customer) => customer.owner, kind: 'person' },
              {
                key: 'orders',
                label: 'Orders',
                cell: (customer) => number.format(customer.orders),
                align: 'end',
                kind: 'number',
              },
              {
                key: 'revenue',
                label: 'Revenue',
                cell: (customer) => money(customer.revenue),
                align: 'end',
                kind: 'currency',
              },
            ]}
          />
        }
      />
    }
  />
)

const head = (title: string): PageDefinition['head'] => ({
  title: `${title} · Faifo Design demo`,
  description: 'A sales application built with Faifo Design, shown on the home page of the documentation.',
  lang: 'en',
  scripts: [{ src: '/theme-init.js' }],
  links: [{ rel: 'icon', href: '/_generated/brand/faifo-design-mark-96.png', type: 'image/png' }],
  meta: [
    // The demo is an illustration, not documentation: it stays out of search results.
    { name: 'robots', content: 'noindex' },
    { name: 'color-scheme', content: 'light dark' },
  ],
})

/** Every screen of the demo application as a page of the site. */
export const demoPages = (): PageDefinition[] => [
  definePage({ path: DEMO_ROOT, head: head('Sales overview'), view: overview }),
  ...facets.map((facet) =>
    definePage({
      path: facet.route,
      head: head(facet.state ? `${facet.label} sales orders` : 'Sales orders'),
      view: () => ordersList(facet),
    }),
  ),
  ...orders.map((order) =>
    definePage({ path: orderRoute(order), head: head(order.id), view: () => orderRecord(order) }),
  ),
  definePage({ path: `${DEMO_ROOT}customers/`, head: head('Customers'), view: customersList }),
]
