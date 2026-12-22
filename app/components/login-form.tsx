"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { Button, TextField } from "./ui";

const demo = { email: "owner@tradeos.test", password: "demo-owner" };

export function LoginForm() {
  const router = useRouter();
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState(false);
  const toggle = visible ? "Hide password" : "Show password";
  const Visibility = visible ? EyeOff : Eye;

  function enterDemo() {
    router.replace("/launcher");
  }

  return (
    <form onChange={() => setError(false)} onSubmit={(event) => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      if (data.get("email") === demo.email && data.get("password") === demo.password) {
        enterDemo();
      } else {
        setError(true);
      }
    }}>
      <TextField id="email" name="email" label="Email address" type="email" icon={Mail}
        placeholder="you@example.com" autoComplete="username" required defaultValue={demo.email} />
      <TextField id="password" name="password" label="Password" icon={LockKeyhole}
        type={visible ? "text" : "password"} autoComplete="current-password" required
        placeholder="Enter password" defaultValue={demo.password}
        trailing={<Button variant="icon" aria-label={toggle} onClick={() => setVisible(!visible)}>
          <Visibility size={19} aria-hidden />
        </Button>} />
      {error && <p className="text-sm text-red-700" role="alert">Only the sample account works here. Use the demo button below.</p>}
      <Button type="submit">Sign in <ArrowRight size={18} aria-hidden /></Button>
      <div className="divider">or</div>
      <Button variant="secondary" onClick={enterDemo}>Continue as demo owner</Button>
    </form>
  );
}
