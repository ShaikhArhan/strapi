import { clearAuthCookie } from "@/lib/auth";
import { NextResponse } from "next/server"

export const POST = async(req:Request) =>{
    await clearAuthCookie();
    return NextResponse.json({ok:true})
}