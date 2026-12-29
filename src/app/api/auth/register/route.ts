import { NextResponse } from "next/server";
import { setSessionCookie } from "@/lib/auth";
import { registerUser } from "@/lib/store";
import { registerSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid registration data." },
        { status: 400 }
      );
    }

    const user = await registerUser(parsed.data);
    const response = NextResponse.json({ user }, { status: 201 });
    setSessionCookie(response, user.id, request);
    return response;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unable to create account.";
    const status = message.includes("already exists") ? 409 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
