import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { User as UserIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_app/profile")({
  head: () => ({
    meta: [{ title: "Profile - KrishiSense" }],
  }),
  component: Page,
});

const inputClass =
  "h-11 w-full rounded-xl border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary";

function Page() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      const u = data.user;
      if (!u) return;
      const meta = (u.user_metadata ?? {}) as Record<string, unknown>;
      setEmail(u.email ?? "");
      setName(typeof meta.name === "string" ? meta.name : (u.email ?? "").split("@")[0]);
    });
  }, []);

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (pw.length < 8) {
      setMsg({ ok: false, text: "Password must be at least 8 characters." });
      return;
    }
    if (pw !== pw2) {
      setMsg({ ok: false, text: "Passwords do not match." });
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) {
      setMsg({ ok: false, text: error.message });
      return;
    }
    setPw("");
    setPw2("");
    setMsg({ ok: true, text: "Password updated." });
  }

  async function logout() {
    await supabase.auth.signOut();
    navigate({ to: "/login" });
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="flex items-center gap-2 text-2xl font-bold">
        <UserIcon className="size-6 text-primary" aria-hidden />
        Profile
      </h1>

      <section className="mt-6 rounded-2xl border bg-card p-5">
        <h2 className="text-lg font-semibold">Account</h2>
        <dl className="mt-3 space-y-2 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Name</dt>
            <dd className="font-medium">{name}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Email</dt>
            <dd className="font-medium">{email}</dd>
          </div>
        </dl>
      </section>

      <form onSubmit={changePassword} className="mt-6 space-y-4 rounded-2xl border bg-card p-5">
        <h2 className="text-lg font-semibold">Change password</h2>
        <label className="block text-sm">
          <span className="font-medium">New password</span>
          <input
            type="password"
            className={inputClass + " mt-1"}
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            autoComplete="new-password"
          />
        </label>
        <label className="block text-sm">
          <span className="font-medium">Confirm new password</span>
          <input
            type="password"
            className={inputClass + " mt-1"}
            value={pw2}
            onChange={(e) => setPw2(e.target.value)}
            autoComplete="new-password"
          />
        </label>
        {msg ? (
          <p role="alert" className={msg.ok ? "text-sm text-primary" : "text-sm text-destructive"}>
            {msg.text}
          </p>
        ) : null}
        <Button type="submit" className="h-11 w-full" disabled={busy}>
          {busy ? "Updating..." : "Update password"}
        </Button>
      </form>

      <section className="mt-6 rounded-2xl border bg-card p-5">
        <h2 className="text-lg font-semibold">Session</h2>
        <Button variant="outline" className="mt-3 h-11 w-full" onClick={logout}>
          Log out
        </Button>
      </section>
    </div>
  );
}
