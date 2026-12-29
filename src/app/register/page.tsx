import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { getSessionUserId } from "@/lib/auth";
import { getUserById } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  const userId = await getSessionUserId();
  if (userId) {
    const user = await getUserById(userId);
    if (user) redirect("/dashboard");
  }
  return <AuthForm mode="register" />;
}
