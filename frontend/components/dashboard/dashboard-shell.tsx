"use client";
import type { ReactNode } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { CodeIcon, ImageIcon, LogOutIcon, MessageCircle, Sparkle, User, VideoIcon } from 'lucide-react'
import { logoutAction } from '@/actions/auth';
import { ModeToggle } from '../ui/mode-toggle';

const nav = [
    { href: "/chat", lable: "Chat", icon: MessageCircle },
    { href: "/code", lable: "Code", icon: CodeIcon },
    { href: "/image", lable: "Image", icon: ImageIcon },
    { href: "/video", lable: "Video", icon: VideoIcon },
]

type DashboardShellProps = {
    userEmail: string
    children: ReactNode
}

export const DashboardShell = ({ userEmail, children }: DashboardShellProps) => {
    const pathname = usePathname()
    return (
        <div className="flex h-screen w-screen flex-col bg-background md:flex-row">
            <aside className="flex shrink-0 flex-col border-b border-border bg-card/40 md:w-56 md:border-r md:border-b-0 md:min-h-screen">
                <div className='flex flex-col gap-3 p-3 md:p-4'>
                    <Link
                        href="/dashboard"
                        className="flex items-center justify-center rounded-md bg-muted/50 p-2 text-sm font-medium transition-colors hover:bg-muted"
                    >
                        <span className="flex h-8 w-8 items-center justify-center rounded-md bg-muted text-muted-foreground">
                            <Sparkle className="h-4 w-4" />
                        </span>
                        <span className="font-heading text-sm font-semibold tracking-tight">
                            AIverse
                        </span>
                    </Link>
                    <nav className="flex gap-0.5 md:flex-col overflow-x-auto pb-0.5 md:overflow-visible md:pb-0"
                        aria-label="Workspace"
                    >
                        {nav.map(({ href, lable, icon: Icon }) => {
                            const active = pathname === href || pathname?.startsWith(`${href}/`);
                            return (
                                <Link
                                    key={href}
                                    href={href}
                                    className={cn("flex items-center gap-2 rounded-md p-2 text-sm font-medium transition-colors hover:bg-muted", active ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground hover:bg-muted/60")}
                                >
                                    <Icon className={cn("h-4 w-4 shrink-0", active ? "text-primary" : "text-muted-foreground")} />
                                    {lable}
                                </Link>
                            )
                        })}
                    </nav>
                </div>
                <div className="mt-auto flex flex-col gap-3 border-t border-border p-3 md:p-4">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-medium tracking-wider text-muted-forground uppercase">Theme</span>
                        <ModeToggle />
                    </div>
                    <div className="flex min-w-0 item-center gap-2 rounded-md border border-border/60 bg-background/80 px-2.5 py-2">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center bg-muted text-foreground/90">
                            <User className="h-4 w-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                            <p className='text-[10px] font-midium tracking-wider text-muted-foreground uppercase'>
                                Signed in
                            </p>
                            <p className="truncate text-xs text-foreground" title={userEmail}>
                                {userEmail}
                            </p>
                        </div>
                    </div>
                    <form action={() => { logoutAction() }} className="w-full">
                        <Button type="submit" variant="outline" className="h-9 gap-2 w-full">
                            <LogOutIcon className="h-4 w-4" />
                            Log out
                        </Button>
                    </form>
                </div>
            </aside>
            <main className='main-h-0 flex-1 p-6 md:p-8'>
                {children}
            </main>
        </div>
    )
}