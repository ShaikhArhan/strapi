"use server";

import { clearAuthCookie } from "@/lib/auth";
import { redirect } from "next/navigation";

export const logoutAction =async()=>{
    await clearAuthCookie();
    redirect("/login");
}