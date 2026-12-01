import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthShell, FieldError } from "@/components/ks/AuthShell";
import { authService } from "@/services/authService";
import { useAuth } from "@/hooks/useAuth";
import { fieldErrors, loginSchema } from "@/lib/validation";

export const Route = createFileRoute("/login")({
  ssr: false,
  beforeLoad: async () => {
    if (await authService.getUser()) throw redirect({ to: "/dashboard" });
  },
  head: () => ({
    meta: [
      { title: "Log in — KrishiSense" },
      { name: "description", content: "Log in to your KrishiSense farm dashboard." },
      { property: "og:title", content: "Log in — KrishiSense" },
      { property: "og:description", content: "Log in to your KrishiSense farm dashboard." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Login,
});

function Login() {
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const parsed = loginSchema.safeParse({ email: fd.get("email"), password: fd.get("password") });
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    setBusy(true);
    try {
      setUser(await authService.login(parsed.data.email, parsed.data.password));
      navigate({ to: "/dashboard" });
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : "Login failed" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Welcome back" subtitle="Log in to see your fields.">
      <form onSubmit={submit} noValidate className="space-y-5">
        {errors["form"] && <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">{errors["form"]}</p>}
        <div>
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" autoComplete="email" className="mt-1.5 h-12" aria-invalid={!!errors["email"]} aria-describedby="email-err" />
          <FieldError id="email-err" msg={errors["email"]} />
        </div>
        <div>
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link to="/forgot-password" className="text-sm font-medium text-primary underline-offset-4 hover:underline">Forgot password?</Link>
          </div>
          <Input id="password" name="password" type="password" autoComplete="current-password" className="mt-1.5 h-12" aria-invalid={!!errors["password"]} aria-describedby="pw-err" />
          <FieldError id="pw-err" msg={errors["password"]} />
        </div>
        <Button type="submit" className="h-12 w-full text-base" disabled={busy}>
          {busy && <Loader2 className="size-4 animate-spin" aria-hidden />} Log in
        </Button>
        <p className="text-center text-sm text-muted-foreground">
          New here? <Link to="/register" className="font-medium text-primary underline-offset-4 hover:underline">Create an account</Link>
        </p>
      </form>
    </AuthShell>
  );
}
