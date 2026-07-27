import { setAuthCookie } from "@/lib/auth";
import { loginWithStrapi } from "@/lib/strapi";
import { NextResponse } from "next/server";

interface LoginBody {
  identifier: string;
  password: string;
}

export const POST = async (req: Request, res: Response) => {
  try {
    const { identifier = "", password = "" }: LoginBody = await req.json();
    const auth = await loginWithStrapi(identifier, password);
    await setAuthCookie(auth.jwt);
    return NextResponse.json({ user: auth.user });
  } catch (error) {
    return NextResponse.json({ error: error }, { status: 500 });
  }
};
