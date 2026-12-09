import { renderToStaticString, trustedMarkup } from '@ketvietlab/ketjs-view'
import { Fragment } from '@ketvietlab/ketjs-view/jsx-runtime'
import type { RenderResult } from './renderer.ts'
import * as icon from './primitives/icon/index.tsx'
import * as actions from './primitives/actions/index.tsx'
import * as status from './primitives/status/index.tsx'
import * as feedback from './primitives/feedback/index.tsx'
import * as field from './primitives/field/index.tsx'
import * as navigation from './primitives/navigation/index.tsx'
import * as progress from './primitives/progress/index.tsx'
import * as menu from './interactions/menu/index.tsx'
import * as popover from './interactions/popover/index.tsx'
import * as tooltip from './interactions/tooltip/index.tsx'
import * as dialog from './interactions/dialog/index.tsx'
import * as toast from './interactions/toast/index.tsx'
import * as spinner from './interactions/spinner/index.tsx'
import * as skeleton from './interactions/skeleton/index.tsx'
import * as faifoTable from './interactions/faifo-table/index.tsx'
import * as faifoGrid from './interactions/faifo-grid/index.tsx'
import * as contextButton from './interactions/context-button/index.tsx'
import * as scalarFields from './forms/scalar-fields/index.tsx'
import * as combobox from './forms/combobox/index.tsx'
import * as datePresets from './forms/date-presets/index.tsx'
import * as dateTime from './forms/date-time/index.tsx'
import * as upload from './forms/upload/index.tsx'
import * as relationPicker from './forms/relation-picker/index.tsx'
import * as listControls from './data-operations/list-controls/index.tsx'
import * as inlineEdit from './data-operations/inline-edit/index.tsx'
import * as resourceList from './data-display/resource-list/index.tsx'
import * as dataGrid from './data-display/data-grid/index.tsx'
import * as tree from './data-display/tree/index.tsx'
import * as matrix from './data-display/matrix/index.tsx'
import * as barChart from './data-display/bar-chart/index.tsx'
import * as columnChart from './data-display/column-chart/index.tsx'
import * as qrCode from './data-display/qr-code/index.tsx'
import * as signatureBlock from './data-display/signature-block/index.tsx'
import * as timeframeFilter from './data-operations/timeframe-filter/index.tsx'
import * as display from './record/display/index.tsx'
import * as formattedValues from './record/formatted-values/index.tsx'
import * as composition from './record/composition/index.tsx'
import * as activity from './record/activity/index.tsx'
import * as stagePath from './record/stage-path/index.tsx'
import * as media from './record/media/index.tsx'
import * as layout from './layouts/layout/index.tsx'
import * as shell from './layouts/shell/index.tsx'
import * as appNavigation from './layouts/app-navigation/index.tsx'
import * as dataTable from './patterns/data-table/index.tsx'
import * as listChrome from './patterns/list-chrome/index.tsx'
import * as workspacePage from './patterns/workspace-page/index.tsx'
import * as dashboardPage from './patterns/dashboard-page/index.tsx'
import * as boardPage from './patterns/board-page/index.tsx'
import * as modalSheet from './patterns/modal-sheet/index.tsx'
import * as helpDrawer from './patterns/help-drawer/index.tsx'
import * as markdown from './content/markdown/index.tsx'
import * as peek from './patterns/peek/index.tsx'
import * as dock from './patterns/dock/index.tsx'
import * as embeddedPage from './patterns/embedded-page/index.tsx'
import * as fullScreenPage from './patterns/full-screen-page/index.tsx'
import * as pipeline from './patterns/pipeline/index.tsx'
import * as settingsDirectory from './patterns/settings-directory/index.tsx'
import * as recordForm from './patterns/record-form/index.tsx'
import * as reorderList from './interactions/reorder-list/index.tsx'

/** Compose HTML produced by this entry in a slot that expects markup. */
export const htmlFragment = (markup: string): RenderResult => Fragment({ children: trustedMarkup(markup) })

const render =
  <Props>(component: (props: Props) => RenderResult) =>
  (props: Props): string =>
    renderToStaticString(component(props))

export const Icon = render(icon.Icon)
export const ActionGroup = render(actions.ActionGroup)
export const Button = render(actions.Button)
export const IconButton = render(actions.IconButton)
export const LinkButton = render(actions.LinkButton)
export const Link = render(actions.Link)
export const Avatar = render(status.Avatar)
export const Badge = render(status.Badge)
export const Code = render(status.Code)
export const CodeBlock = render(status.CodeBlock)
export const CountBadge = render(status.CountBadge)
export const Tag = render(status.Tag)
export const TagAdd = render(status.TagAdd)
export const Text = render(status.Text)
export const MediaLabel = render(status.MediaLabel)
export const EmptyState = render(feedback.EmptyState)
export const LoadingState = render(feedback.LoadingState)
export const Notice = render(feedback.Notice)
export const Field = render(field.Field)
export const Breadcrumbs = render(navigation.Breadcrumbs)
export const NavItem = render(navigation.NavItem)
export const NavList = render(navigation.NavList)
export const Tab = render(navigation.Tab)
export const TabPanel = render(navigation.TabPanel)
export const TabbedView = render(navigation.TabbedView)
export const Tabs = render(navigation.Tabs)
export const Progress = render(progress.Progress)
export const ActionMenu = render(menu.ActionMenu)
export const Menu = render(menu.Menu)
export const Popover = render(popover.Popover)
export const Tooltip = render(tooltip.Tooltip)
export const ConfirmDialog = render(dialog.ConfirmDialog)
export const Dialog = render(dialog.Dialog)
export const Toast = render(toast.Toast)
export const ToastRegion = render(toast.ToastRegion)
export const Spinner = render(spinner.Spinner)
export const Skeleton = render(skeleton.Skeleton)
export const FaifoTable = render(faifoTable.FaifoTable)
export const FaifoGridPlaceholder = render(faifoGrid.FaifoGridPlaceholder)
export const ContextButton = render(contextButton.ContextButton)
export const Checkbox = render(scalarFields.Checkbox)
export const CheckboxGroup = render(scalarFields.CheckboxGroup)
export const MoneyField = render(scalarFields.MoneyField)
export const NumberField = render(scalarFields.NumberField)
export const RadioGroup = render(scalarFields.RadioGroup)
export const SearchField = render(scalarFields.SearchField)
export const Select = render(scalarFields.Select)
export const Switch = render(scalarFields.Switch)
export const TextArea = render(scalarFields.TextArea)
export const TextField = render(scalarFields.TextField)
export const Combobox = render(combobox.Combobox)
export const MultiCombobox = render(combobox.MultiCombobox)
export const TagPicker = render(combobox.TagPicker)
export const DatePresetPicker = render(datePresets.DatePresetPicker)
export const DatePicker = render(dateTime.DatePicker)
export const DateRangePicker = render(dateTime.DateRangePicker)
export const DateTimePicker = render(dateTime.DateTimePicker)
export const TimePicker = render(dateTime.TimePicker)
export const DropZone = render(upload.DropZone)
export const FileUpload = render(upload.FileUpload)
export const ImageDropZone = render(upload.ImageDropZone)
export const RelationPicker = render(relationPicker.RelationPicker)
export const AppliedFilters = render(listControls.AppliedFilters)
export const FilterBar = render(listControls.FilterBar)
export const SavedViews = render(listControls.SavedViews)
export const SearchBar = render(listControls.SearchBar)
export const SortMenu = render(listControls.SortMenu)
export const ViewSettings = render(listControls.ViewSettings)
export const InlineEdit = render(inlineEdit.InlineEdit)
export const ResourceList = render(resourceList.ResourceList)
export const DataGrid = render(dataGrid.DataGrid)
export const Tree = render(tree.Tree)
export const TreeGrid = render(tree.TreeGrid)
export const DataMatrix = render(matrix.DataMatrix)
export const BarChart = render(barChart.BarChart)
export const ColumnChart = render(columnChart.ColumnChart)
export const QrCode = render(qrCode.QrCode)
export { qrSvg } from './data-display/qr-code/index.tsx'
export { searchFilterRuleLabel } from './interactions/search-filter/index.tsx'
export { sortUploadFiles } from './forms/upload/index.tsx'
export const SignatureBlock = render(signatureBlock.SignatureBlock)
export const TimeframeFilter = render(timeframeFilter.TimeframeFilter)
export const AvatarGroup = render(display.AvatarGroup)
export const DescriptionList = render(display.DescriptionList)
export const KeyValue = render(display.KeyValue)
export const Person = render(display.Person)
export const Status = render(display.Status)
export const FormattedDate = render(formattedValues.FormattedDate)
export const FormattedMoney = render(formattedValues.FormattedMoney)
export const FormattedNumber = render(formattedValues.FormattedNumber)
export const RecordActions = render(composition.RecordActions)
export const RecordRail = render(composition.RecordRail)
export const RecordSummary = render(composition.RecordSummary)
export const ActivityTimeline = render(activity.ActivityTimeline)
export const AuditLog = render(activity.AuditLog)
export const StagePath = render(stagePath.StagePath)
export const Attachments = render(media.Attachments)
export const MediaGallery = render(media.MediaGallery)
export const Thumbnail = render(media.Thumbnail)
export const CardGrid = render(layout.CardGrid)
export const ContentCard = render(layout.ContentCard)
export const Disclosure = render(layout.Disclosure)
export const Grid = render(layout.Grid)
export const Inline = render(layout.Inline)
export const KanbanCard = render(layout.KanbanCard)
export const KanbanGrid = render(layout.KanbanGrid)
export const Metric = render(layout.Metric)
export const Section = render(layout.Section)
export const Stack = render(layout.Stack)
export const Surface = render(layout.Surface)
export const AppBrand = render(shell.AppBrand)
export const AppSwitcherHelp = render(shell.AppSwitcherHelp)
export const AppTopbar = render(shell.AppTopbar)
export const Page = render(shell.Page)
export const PageHeader = render(shell.PageHeader)
export const RecordCanvas = render(shell.RecordCanvas)
export const RecordSection = render(shell.RecordSection)
export const NavigationGroup = render(appNavigation.NavigationGroup)
export const NavigationHeader = render(appNavigation.NavigationHeader)
export const NavigationItem = render(appNavigation.NavigationItem)
export const NavigationTrigger = render(appNavigation.NavigationTrigger)
export const NavigationToggle = render(appNavigation.NavigationToggle)
export const DataTable = render(dataTable.DataTable)
export const BulkActions = render(listChrome.BulkActions)
export const ListChrome = render(listChrome.ListChrome)
export const PagerBar = render(listChrome.PagerBar)
export const WorkspacePage = render(workspacePage.WorkspacePage)
export const DashboardPage = render(dashboardPage.DashboardPage)
export const BoardPage = render(boardPage.BoardPage)
export const ModalSheet = render(modalSheet.ModalSheet)
export const HelpDrawer = render(helpDrawer.HelpDrawer)
export const MarkdownContent = render(markdown.MarkdownContent)
export const MermaidDiagram = render(markdown.MermaidDiagram)
export const Peek = render(peek.Peek)
export const PeekLayout = render(peek.PeekLayout)
export const Dock = render(dock.Dock)
export const DockRegion = render(dock.DockRegion)
export const EmbeddedPage = render(embeddedPage.EmbeddedPage)
export const FullScreenPage = render(fullScreenPage.FullScreenPage)
export const Pipeline = render(pipeline.Pipeline)
export const SettingsDirectory = render(settingsDirectory.SettingsDirectory)
export const FormActions = render(recordForm.FormActions)
export const FormGrid = render(recordForm.FormGrid)
export const RecordForm = render(recordForm.RecordForm)
export const ReorderList = render(reorderList.ReorderList)

export {
  type IslandHandle,
  type LightboxMountProps,
  type RelationSelectMountProps,
  type SearchFilterMountProps,
  type FaifoTableMountProps,
  type FaifoGridMountProps,
  mountLightbox,
  mountRelationSelect,
  mountSearchFilter,
  mountFaifoTable,
  mountFaifoGrid,
} from './html-islands.ts'
