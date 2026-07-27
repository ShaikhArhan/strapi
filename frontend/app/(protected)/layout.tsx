import { DashboardShell } from '@/components/dashboard/dashboard-shell';
import { requiredAuth } from '@/lib/auth'
import React from 'react'

const HomePageLayout = async ({
    children
}: {
    children: React.ReactNode
}) => {
    const user = await requiredAuth();
    return (
        <DashboardShell userEmail={user.email}>{children}</DashboardShell>
    )
}

export default HomePageLayout