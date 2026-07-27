import { setAuthCookie } from "@/lib/auth";
import { registerWithStrapi } from "@/lib/strapi";
import { NextResponse } from "next/server";

interface RegisterBody {
  username: string;
  email: string;
  password: string;
}

export const POST = async (req: Request, res: Response) => {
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
    return NextResponse.json({ error: error }, { status: 500 });
  }
};
