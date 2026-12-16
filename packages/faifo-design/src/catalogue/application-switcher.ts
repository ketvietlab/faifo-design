import type { AppSwitcherProps } from '../layouts/shell/index.tsx'
import {
  iconCalculator,
  iconGitBranch,
  iconGlobe,
  iconHotel,
  iconPhone,
  iconShoppingBag,
} from '../primitives/icon/symbols.generated.ts'

export const exampleApplications: AppSwitcherProps = {
  label: 'Applications',
  helpLabel: 'Screen help',
  settings: {
    id: 'example-app-settings',
    label: 'Settings',
    items: [
      { id: 'application', label: 'Application settings', href: '#settings-application' },
      { id: 'workspace', label: 'Workspace', href: '#settings-workspace' },
      { id: 'account', label: 'Account & access', href: '#settings-account' },
    ],
  },
  activeId: 'sales',
  items: [
    { id: 'sales', label: 'Sales', href: '#app-sales', icon: iconShoppingBag },
    { id: 'stay', label: 'Stay', href: '#app-stay', icon: iconHotel },
    { id: 'website', label: 'Website', href: '#app-website', icon: iconGlobe },
    { id: 'flow', label: 'Flow', href: '#app-flow', icon: iconGitBranch },
    { id: 'accounting', label: 'Accounting', href: '#app-accounting', icon: iconCalculator },
    // Switches the whole shell in hosts with fragment navigation.
    { id: 'phone', label: 'Phone', href: '#app-phone', icon: iconPhone, sameTab: true },
  ],
}
