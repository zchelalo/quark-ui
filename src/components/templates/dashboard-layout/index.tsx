import type { ReactNode } from 'react'
import { Sidebar, type SidebarProps } from '@/components/organisms/sidebar'
import styles from '@/components/templates/dashboard-layout/dashboard-layout.module.css'
import { cx } from '@/lib/cx'

export interface DashboardLayoutProps {
  as?: 'main' | 'div'
  children: ReactNode
  className?: string
  contentClassName?: string
  fullHeight?: boolean
  sidebar: SidebarProps
}

export function DashboardLayout({
  as = 'main',
  children,
  className,
  contentClassName,
  fullHeight = true,
  sidebar,
}: DashboardLayoutProps) {
  const Content = as === 'div' ? 'div' : 'main'

  return (
    <div
      className={cx(styles.root, fullHeight && styles.fullHeight, className)}
    >
      <Sidebar {...sidebar} />
      <Content className={cx(styles.content, contentClassName)}>
        {children}
      </Content>
    </div>
  )
}
