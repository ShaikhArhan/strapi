import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AUTH_COOKIE_NAME, fetchCurrentUser } from "@/lib/strapi";

const AUTH_COOKIE_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

const authCookieOptions = () => {
  return {
    httpOnly: true,
    maxAge: AUTH_COOKIE_MAX_AGE,
    path: "/",
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
  };
};

export const setAuthCookie = async (jwt: string) => {
  const cookieStore = await cookies();
  cookieStore.set(AUTH_COOKIE_NAME, jwt, authCookieOptions());
};

export const clearAuthCookie = async () => {
  const cookieStore = await cookies();
  cookieStore.delete(AUTH_COOKIE_NAME);
};

export const getAuthToken = async () => {
  const cookieStore = await cookies();
  return cookieStore.get(AUTH_COOKIE_NAME)?.value;
};

export const getCurrentUser = async () => {
  const token = await getAuthToken();
  if (!token) {
    return null;
  }
  try {
    return await fetchCurrentUser(token);
  } catch (error) {
    return null;
  }
};

export const requiredAuth = async (redirectTo = "/login") => {
  const user = await getCurrentUser();

  if (!user) {
    redirect(redirectTo);
  }
  return user;
};

export const requiredNoAuth = async (redirectTo = "/") => {
  const user = await getCurrentUser();
  if (user) {
    redirect(redirectTo);
  }
  return null;
};
