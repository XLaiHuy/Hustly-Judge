"use client";
import { T } from "@/ui/i18n";

import { useParams } from "next/navigation";
import { useForm, send } from "@/ui/fields";
import { useDemo } from "@/ui/shell";
export default function Auth() {
  const { action } = useParams(),
    signup = action === "signup";
  const { demo } = useDemo();
  const { v, field, run, alert, busy } = useForm({ role: "STUDENT" });
  function submit(role?: string) {
    run(async () => {
      await send("auth/" + (role ? "demo" : action), role ? { role } : v);
      if (role === "echo") {
        location.assign("/competition/demo-1/pool?tab=rounds#consent");
        return;
      }
      const dest = new URL(
        new URLSearchParams(location.search).get("callbackUrl") || "/",
        location.origin,
      );
      location.assign(dest.origin === location.origin ? dest.href : "/");
    });
  }
  return (
    <main className="wrap narrow">
      <form
        className="stack panel"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <h1>
          <T s={signup ? "Create your account" : "Welcome back"} />
        </h1>
        {signup && (
          <>
            {field("name", "Full name*")}
            {field("role", "Role*", ["STUDENT", "ORGANIZER"])}
          </>
        )}
        {field("email", "Email*", "email")}
        {field("password", "Password (8+ characters)*", "password", {
          minLength: 8,
        })}
        {alert}
        <button disabled={busy} className="btn">
          <T s={signup ? "Sign up" : "Login"} />
        </button>
        <a href={signup ? "/auth/login" : "/auth/signup"}>
          <T s={signup ? "Login" : "Create an account"} />
        </a>
        {!signup &&
          demo &&
          ["Student", "Organizer", "Judge", "Echo"].map((x) => (
            <button
              key={x}
              type="button"
              className="btn alt"
              disabled={busy}
              onClick={() => submit(x.toLowerCase())}
            >
              {x === "Echo" ? (
                <T s="Team Echo demo" />
              ) : x === "Judge" ? (
                <T s="Judge demo" />
              ) : (
                <>
                  <T s={"Quick Demo Login:"} /> <T s={x} />
                </>
              )}
            </button>
          ))}
      </form>
    </main>
  );
}
