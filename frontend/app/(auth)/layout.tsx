import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { requiredNoAuth } from '@/lib/auth'
import React from 'react'

const AuthLayout = async({
    children
}: {
    children: React.ReactNode
}) => {
    await requiredNoAuth();
    return (
        <main className="flex min-h-screen flex-1 items-center justify-center bg-muted/40 px-4 py-12">
            <Card className="w-full max-w-sm shadow-sm">
                <CardHeader className="text-center">
                    <p className="text-sm font-medium text-primary">AI SaaS</p>
                    <CardTitle className="text-2x1 font-semibold tracking-tight">
                        Welcome back
                    </CardTitle>
                    <CardDescription>
                        Authenticate with your Strapi account to continue.
                    </CardDescription>
                </CardHeader>
                <CardContent>{children}</CardContent>
            </Card>
        </main>
    )
}

export default AuthLayout