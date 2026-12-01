import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthShell, FieldError } from "@/components/ks/AuthShell";
import { authService } from "@/services/authService";
import { useAuth } from "@/hooks/useAuth";
import { fieldErrors, registerSchema } from "@/lib/validation";

export const Route = createFileRoute("/register")({
  ssr: false,
  beforeLoad: async () => {
    if (await authService.getUser()) throw redirect({ to: "/dashboard" });
  },
  head: () => ({
    meta: [
      { title: "Create account — KrishiSense" },
      { name: "description", content: "Create a free KrishiSense account." },
      { property: "og:title", content: "Create account — KrishiSense" },
      { property: "og:description", content: "Create a free KrishiSense account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Register,
});

const fields = [
  { name: "name", label: "Full name", type: "text", auto: "name" },
  { name: "email", label: "Email", type: "email", auto: "email" },
  { name: "password", label: "Password", type: "password", auto: "new-password", hint: "At least 8 characters, with a letter and a number." },
  { name: "confirm", label: "Confirm password", type: "password", auto: "new-password" },
] as const;

function Register() {
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const parsed = registerSchema.safeParse(Object.fromEntries(fields.map((f) => [f.name, String(fd.get(f.name) ?? "")])));
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    setBusy(true);
    try {
      setUser(await authService.register(parsed.data.name, parsed.data.email, parsed.data.password));
      navigate({ to: "/dashboard" });
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : "Registration failed" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Create your account" subtitle="Free forever. No sensors required.">
      <form onSubmit={submit} noValidate className="space-y-5">
        {errors["form"] && <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">{errors["form"]}</p>}
        {fields.map((f) => (
          <div key={f.name}>
            <Label htmlFor={f.name}>{f.label}</Label>
            <Input id={f.name} name={f.name} type={f.type} autoComplete={f.auto} className="mt-1.5 h-12" aria-invalid={!!errors[f.name]} aria-describedby={`${f.name}-err`} />
            {"hint" in f && !errors[f.name] && <p className="mt-1.5 text-xs text-muted-foreground">{f.hint}</p>}
            <FieldError id={`${f.name}-err`} msg={errors[f.name]} />
          </div>
        ))}
        <Button type="submit" className="h-12 w-full text-base" disabled={busy}>
          {busy && <Loader2 className="size-4 animate-spin" aria-hidden />} Create account
        </Button>
        <p className="text-center text-sm text-muted-foreground">
          Already have an account? <Link to="/login" className="font-medium text-primary underline-offset-4 hover:underline">Log in</Link>
        </p>
      </form>
    </AuthShell>
  );
}
