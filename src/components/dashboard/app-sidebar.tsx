'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
} from '@/components/ui/sidebar'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Inbox, Calendar, ListTodo, Settings, BarChart3 } from 'lucide-react'
import type { Profile } from '@/lib/supabase/types'
import { ThemeToggle } from '@/components/theme-toggle'

interface AppSidebarProps {
  profile: Profile | null
}

const menuItems = [
  {
    title: 'Inbox',
    icon: Inbox,
    href: '/dashboard',
  },
  {
    title: 'Upcoming',
    icon: Calendar,
    href: '/dashboard/upcoming',
  },
  {
    title: 'All Tasks',
    icon: ListTodo,
    href: '/dashboard/tasks',
  },
  {
    title: 'Statistics',
    icon: BarChart3,
    href: '/dashboard/statistics',
  },
]

export function AppSidebar({ profile }: AppSidebarProps) {
  const pathname = usePathname()

  return (
    <Sidebar>
      <SidebarHeader className="border-b border-sidebar-border p-4">
        <Link href="/dashboard" className="flex items-center gap-2">
          <Image src="/logo.png" alt="planir.ai" width={50} height={32} />
          <span className="font-semibold text-[#90b493]">planir.ai</span>
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname === item.href}
                  >
                    <Link href={item.href}>
                      <item.icon className="h-4 w-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border p-4">
        <div className="flex items-center gap-3">
          <Avatar className="h-8 w-8">
            <AvatarImage src={profile?.avatar_url || undefined} />
            <AvatarFallback>
              {profile?.full_name?.charAt(0) || profile?.email?.charAt(0) || 'U'}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 overflow-hidden">
            <p className="truncate text-sm font-medium text-sidebar-foreground">
              {profile?.full_name || 'User'}
            </p>
            <p className="truncate text-xs text-sidebar-foreground/60">
              {profile?.email}
            </p>
          </div>
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <Link href="/dashboard/settings">
              <Settings className="h-4 w-4 text-sidebar-foreground/60 hover:text-sidebar-foreground" />
            </Link>
          </div>
        </div>
      </SidebarFooter>
    </Sidebar>
  )
}
