import Image from "next/image";
import { Brand } from "../components/ui";
import { LoginForm } from "../components/login-form";

export const metadata = { title: "Sign in · TradeOS" };

export default function Login() {
  return (
    <main className="login">
      <div className="login-side">
        <div className="login-content">
          <Brand />
          <h1>Welcome back</h1>
          <p>Sign in to your TradeOS workspace.</p>
          <LoginForm />
          <p className="demo-note">Preview only. Use the sample details above.</p>
        </div>
      </div>
      <aside className="scene" aria-label="TradeOS for distribution and retail">
        <Image src="/shop.svg" width={720} height={520} alt="" unoptimized loading="eager" />
        <h2>Two businesses. One workspace.</h2>
        <p>Track sales, stock and profit across distribution and retail.</p>
      </aside>
    </main>
  );
}
