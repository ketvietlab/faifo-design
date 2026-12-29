import { renderToStaticString, trustedMarkup } from '@faifoapp/ketjs-view'
import { Fragment } from '@faifoapp/ketjs-view/jsx-runtime'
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
import * as timelineBoardLegend from './interactions/timeline-board/legend.tsx'
import * as reorderList from './interactions/reorder-list/index.tsx'

/** Compose HTML produced by this entry in a slot that expects markup. */
export const htmlFragment = (markup: string): RenderResult => Fragment({ children: trustedMarkup(markup) })

const render =
  <Props>(component: (props: Props) => RenderResult) =>
  (props: Props): string =>
    renderToStaticString(component(props))

export const Icon = /* @__PURE__ */ render(icon.Icon)
export const ActionGroup = /* @__PURE__ */ render(actions.ActionGroup)
export const BackAction = /* @__PURE__ */ render(actions.BackAction)
export const Button = /* @__PURE__ */ render(actions.Button)
export const IconButton = /* @__PURE__ */ render(actions.IconButton)
export const LinkButton = /* @__PURE__ */ render(actions.LinkButton)
export const LockReason = /* @__PURE__ */ render(actions.LockReason)
export const Link = /* @__PURE__ */ render(actions.Link)
export const Avatar = /* @__PURE__ */ render(status.Avatar)
export const Badge = /* @__PURE__ */ render(status.Badge)
export const Code = /* @__PURE__ */ render(status.Code)
export const CodeBlock = /* @__PURE__ */ render(status.CodeBlock)
export const CountBadge = /* @__PURE__ */ render(status.CountBadge)
export const Tag = /* @__PURE__ */ render(status.Tag)
export const TagAdd = /* @__PURE__ */ render(status.TagAdd)
export const Text = /* @__PURE__ */ render(status.Text)
export const MediaLabel = /* @__PURE__ */ render(status.MediaLabel)
export const EmptyState = /* @__PURE__ */ render(feedback.EmptyState)
export const LoadingState = /* @__PURE__ */ render(feedback.LoadingState)
export const Notice = /* @__PURE__ */ render(feedback.Notice)
export const Field = /* @__PURE__ */ render(field.Field)
export const Breadcrumbs = /* @__PURE__ */ render(navigation.Breadcrumbs)
export const NavItem = /* @__PURE__ */ render(navigation.NavItem)
export const NavList = /* @__PURE__ */ render(navigation.NavList)
export const Tab = /* @__PURE__ */ render(navigation.Tab)
export const TabPanel = /* @__PURE__ */ render(navigation.TabPanel)
export const TabbedView = /* @__PURE__ */ render(navigation.TabbedView)
export const Tabs = /* @__PURE__ */ render(navigation.Tabs)
export const Progress = /* @__PURE__ */ render(progress.Progress)
export const ActionMenu = /* @__PURE__ */ render(menu.ActionMenu)
export const Menu = /* @__PURE__ */ render(menu.Menu)
export const Popover = /* @__PURE__ */ render(popover.Popover)
export const Tooltip = /* @__PURE__ */ render(tooltip.Tooltip)
export const ConfirmDialog = /* @__PURE__ */ render(dialog.ConfirmDialog)
export const Dialog = /* @__PURE__ */ render(dialog.Dialog)
export const Toast = /* @__PURE__ */ render(toast.Toast)
export const ToastRegion = /* @__PURE__ */ render(toast.ToastRegion)
export const Spinner = /* @__PURE__ */ render(spinner.Spinner)
export const Skeleton = /* @__PURE__ */ render(skeleton.Skeleton)
export const FaifoTable = /* @__PURE__ */ render(faifoTable.FaifoTable)
export const FaifoGridPlaceholder = /* @__PURE__ */ render(faifoGrid.FaifoGridPlaceholder)
export const ContextButton = /* @__PURE__ */ render(contextButton.ContextButton)
export const Checkbox = /* @__PURE__ */ render(scalarFields.Checkbox)
export const CheckboxGroup = /* @__PURE__ */ render(scalarFields.CheckboxGroup)
export const MoneyField = /* @__PURE__ */ render(scalarFields.MoneyField)
export const NumberField = /* @__PURE__ */ render(scalarFields.NumberField)
export const RadioGroup = /* @__PURE__ */ render(scalarFields.RadioGroup)
export const SearchField = /* @__PURE__ */ render(scalarFields.SearchField)
export const Select = /* @__PURE__ */ render(scalarFields.Select)
export const Switch = /* @__PURE__ */ render(scalarFields.Switch)
export const TextArea = /* @__PURE__ */ render(scalarFields.TextArea)
export const TextField = /* @__PURE__ */ render(scalarFields.TextField)
export const Combobox = /* @__PURE__ */ render(combobox.Combobox)
export const MultiCombobox = /* @__PURE__ */ render(combobox.MultiCombobox)
export const TagPicker = /* @__PURE__ */ render(combobox.TagPicker)
export const DatePresetPicker = /* @__PURE__ */ render(datePresets.DatePresetPicker)
export const DatePicker = /* @__PURE__ */ render(dateTime.DatePicker)
export const DateRangePicker = /* @__PURE__ */ render(dateTime.DateRangePicker)
export const DateTimePicker = /* @__PURE__ */ render(dateTime.DateTimePicker)
export const TimePicker = /* @__PURE__ */ render(dateTime.TimePicker)
export const DropZone = /* @__PURE__ */ render(upload.DropZone)
export const FileUpload = /* @__PURE__ */ render(upload.FileUpload)
export const ImageDropZone = /* @__PURE__ */ render(upload.ImageDropZone)
export const RelationPicker = /* @__PURE__ */ render(relationPicker.RelationPicker)
export const AppliedFilters = /* @__PURE__ */ render(listControls.AppliedFilters)
export const FilterBar = /* @__PURE__ */ render(listControls.FilterBar)
export const SavedViews = /* @__PURE__ */ render(listControls.SavedViews)
export const SearchBar = /* @__PURE__ */ render(listControls.SearchBar)
export const SortMenu = /* @__PURE__ */ render(listControls.SortMenu)
export const ViewSettings = /* @__PURE__ */ render(listControls.ViewSettings)
export const InlineEdit = /* @__PURE__ */ render(inlineEdit.InlineEdit)
export const ResourceList = /* @__PURE__ */ render(resourceList.ResourceList)
export const DataGrid = /* @__PURE__ */ render(dataGrid.DataGrid)
export const Tree = /* @__PURE__ */ render(tree.Tree)
export const TreeGrid = /* @__PURE__ */ render(tree.TreeGrid)
export const DataMatrix = /* @__PURE__ */ render(matrix.DataMatrix)
export const BarChart = /* @__PURE__ */ render(barChart.BarChart)
export const ColumnChart = /* @__PURE__ */ render(columnChart.ColumnChart)
export const QrCode = /* @__PURE__ */ render(qrCode.QrCode)
export { qrSvg } from './data-display/qr-code/index.tsx'
export { searchFilterRuleLabel } from './interactions/search-filter/index.tsx'
export { sortUploadFiles } from './forms/upload/index.tsx'
export const SignatureBlock = /* @__PURE__ */ render(signatureBlock.SignatureBlock)
export const TimeframeFilter = /* @__PURE__ */ render(timeframeFilter.TimeframeFilter)
export const AvatarGroup = /* @__PURE__ */ render(display.AvatarGroup)
export const DescriptionList = /* @__PURE__ */ render(display.DescriptionList)
export const KeyValue = /* @__PURE__ */ render(display.KeyValue)
export const Person = /* @__PURE__ */ render(display.Person)
export const Status = /* @__PURE__ */ render(display.Status)
export const FormattedDate = /* @__PURE__ */ render(formattedValues.FormattedDate)
export const FormattedMoney = /* @__PURE__ */ render(formattedValues.FormattedMoney)
export const FormattedNumber = /* @__PURE__ */ render(formattedValues.FormattedNumber)
export const RecordActions = /* @__PURE__ */ render(composition.RecordActions)
export const RecordRail = /* @__PURE__ */ render(composition.RecordRail)
export const RecordSummary = /* @__PURE__ */ render(composition.RecordSummary)
export const ActivityTimeline = /* @__PURE__ */ render(activity.ActivityTimeline)
export const AuditLog = /* @__PURE__ */ render(activity.AuditLog)
export const StagePath = /* @__PURE__ */ render(stagePath.StagePath)
export const Attachments = /* @__PURE__ */ render(media.Attachments)
export const MediaGallery = /* @__PURE__ */ render(media.MediaGallery)
export const Thumbnail = /* @__PURE__ */ render(media.Thumbnail)
export const CardGrid = /* @__PURE__ */ render(layout.CardGrid)
export const ContentCard = /* @__PURE__ */ render(layout.ContentCard)
export const Disclosure = /* @__PURE__ */ render(layout.Disclosure)
export const Grid = /* @__PURE__ */ render(layout.Grid)
export const Inline = /* @__PURE__ */ render(layout.Inline)
export const KanbanCard = /* @__PURE__ */ render(layout.KanbanCard)
export const KanbanGrid = /* @__PURE__ */ render(layout.KanbanGrid)
export const Metric = /* @__PURE__ */ render(layout.Metric)
export const Section = /* @__PURE__ */ render(layout.Section)
export const Stack = /* @__PURE__ */ render(layout.Stack)
export const Surface = /* @__PURE__ */ render(layout.Surface)
export const AppBrand = /* @__PURE__ */ render(shell.AppBrand)
export const AppSwitcherHelp = /* @__PURE__ */ render(shell.AppSwitcherHelp)
export const AppTopbar = /* @__PURE__ */ render(shell.AppTopbar)
export const Page = /* @__PURE__ */ render(shell.Page)
export const PageHeader = /* @__PURE__ */ render(shell.PageHeader)
export const RecordCanvas = /* @__PURE__ */ render(shell.RecordCanvas)
export const RecordSection = /* @__PURE__ */ render(shell.RecordSection)
export const NavigationGroup = /* @__PURE__ */ render(appNavigation.NavigationGroup)
export const NavigationHeader = /* @__PURE__ */ render(appNavigation.NavigationHeader)
export const NavigationItem = /* @__PURE__ */ render(appNavigation.NavigationItem)
export const NavigationTrigger = /* @__PURE__ */ render(appNavigation.NavigationTrigger)
export const NavigationToggle = /* @__PURE__ */ render(appNavigation.NavigationToggle)
export const DataTable = /* @__PURE__ */ render(dataTable.DataTable)
export const BulkActions = /* @__PURE__ */ render(listChrome.BulkActions)
export const ListChrome = /* @__PURE__ */ render(listChrome.ListChrome)
export const PagerBar = /* @__PURE__ */ render(listChrome.PagerBar)
export const WorkspacePage = /* @__PURE__ */ render(workspacePage.WorkspacePage)
export const DashboardPage = /* @__PURE__ */ render(dashboardPage.DashboardPage)
export const BoardPage = /* @__PURE__ */ render(boardPage.BoardPage)
export const ModalSheet = /* @__PURE__ */ render(modalSheet.ModalSheet)
export const HelpDrawer = /* @__PURE__ */ render(helpDrawer.HelpDrawer)
export const MarkdownContent = /* @__PURE__ */ render(markdown.MarkdownContent)
export const MermaidDiagram = /* @__PURE__ */ render(markdown.MermaidDiagram)
export const Peek = /* @__PURE__ */ render(peek.Peek)
export const PeekLayout = /* @__PURE__ */ render(peek.PeekLayout)
export const Dock = /* @__PURE__ */ render(dock.Dock)
export const DockRegion = /* @__PURE__ */ render(dock.DockRegion)
export const EmbeddedPage = /* @__PURE__ */ render(embeddedPage.EmbeddedPage)
export const FullScreenPage = /* @__PURE__ */ render(fullScreenPage.FullScreenPage)
export const Pipeline = /* @__PURE__ */ render(pipeline.Pipeline)
export const SettingsDirectory = /* @__PURE__ */ render(settingsDirectory.SettingsDirectory)
export const FormActions = /* @__PURE__ */ render(recordForm.FormActions)
export const FormGrid = /* @__PURE__ */ render(recordForm.FormGrid)
export const RecordForm = /* @__PURE__ */ render(recordForm.RecordForm)
export const TimelineBoardLegend = /* @__PURE__ */ render(timelineBoardLegend.TimelineBoardLegend)
export const ReorderList = /* @__PURE__ */ render(reorderList.ReorderList)

export {
  type IslandHandle,
  type LightboxMountProps,
  type RelationSelectMountProps,
  type SearchFilterHandle,
  type SearchFilterMountProps,
  type FaifoTableMountProps,
  type FaifoGridMountProps,
  mountLightbox,
  mountRelationSelect,
  mountSearchFilter,
  mountFaifoTable,
  mountFaifoGrid,
} from './html-islands.ts'
export { registerIcons } from './primitives/icon/index.tsx'
export type { IconData, IconName, IconSource } from './primitives/icon/index.tsx'
