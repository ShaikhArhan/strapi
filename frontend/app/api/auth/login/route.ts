import { setAuthCookie } from "@/lib/auth";
import { loginWithStrapi } from "@/lib/strapi";
import { NextResponse } from "next/server";

interface LoginBody {
  identifier: string;
  password: string;
}

export const POST = async (req: Request) => {
  try {
    const { identifier = "", password = "" }: LoginBody = await req.json();
    const auth = await loginWithStrapi(identifier, password);
    await setAuthCookie(auth.jwt);
    return NextResponse.json({ user: auth.user });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not sign in.";
    const status = typeof error === "object" && error && "status" in error && typeof error.status === "number"
      ? error.status
      : 500;
    return NextResponse.json({ error: message }, { status });
  }
};
