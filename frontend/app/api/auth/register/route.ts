import { setAuthCookie } from "@/lib/auth";
import { registerWithStrapi } from "@/lib/strapi";
import { NextResponse } from "next/server";

interface RegisterBody {
  username: string;
  email: string;
  password: string;
}

export const POST = async (req: Request) => {
  try {
    const {
      username = "",
      email = "",
      password = "",
    }: RegisterBody = await req.json();
    const auth = await registerWithStrapi(username, email, password);
    await setAuthCookie(auth.jwt);
    return NextResponse.json({ user: auth.user });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not create account.";
    const status = typeof error === "object" && error && "status" in error && typeof error.status === "number"
      ? error.status
      : 500;
    return NextResponse.json({ error: message }, { status });
  }
};
