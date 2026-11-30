import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthShell, FieldError } from "@/components/ks/AuthShell";
import { authService } from "@/services/authService";
import { emailSchema } from "@/lib/validation";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    meta: [
      { title: "Reset password — KrishiSense" },
      { name: "description", content: "Reset your KrishiSense password." },
      { property: "og:title", content: "Reset password — KrishiSense" },
      { property: "og:description", content: "Reset your KrishiSense password." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Forgot,
});

function Forgot() {
  const [err, setErr] = useState<string>();
  const [sent, setSent] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const r = emailSchema.safeParse(new FormData(e.currentTarget).get("email"));
    if (!r.success) return setErr(r.error.issues[0]?.message);
    setErr(undefined);
    await authService.requestPasswordReset(r.data);
    setSent(true);
  };
  return (
    <AuthShell title="Forgot password?" subtitle="We'll send a reset link to your email.">
      {sent ? (
        <div role="status" className="space-y-4">
          <p className="rounded-xl bg-accent p-4 text-accent-foreground">If an account exists for that email, a reset link is on its way.</p>
          <Button asChild variant="outline" className="h-12 w-full"><Link to="/login">Back to log in</Link></Button>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-5">
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" autoComplete="email" className="mt-1.5 h-12" aria-invalid={!!err} aria-describedby="email-err" />
            <FieldError id="email-err" msg={err} />
          </div>
          <Button type="submit" className="h-12 w-full text-base">Send reset link</Button>
          <p className="text-center text-sm"><Link to="/login" className="font-medium text-primary underline-offset-4 hover:underline">Back to log in</Link></p>
        </form>
      )}
    </AuthShell>
  );
}
