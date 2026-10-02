import LoginForm from "@/features/auth/components/LoginForm";
import { Link } from "react-router-dom";

export default function LoginPage() {
  return (
    <div className="w-full max-w-md mx-auto py-8 px-4">
      <div className="text-center">
        <h2 className="text-3xl font-extrabold tracking-tight text-[var(--pulse-text)]">
          Welcome back
        </h2>
        <p className="mt-2 text-sm text-[var(--pulse-text-secondary)]">
          Sign in to your private workspace.
        </p>
      </div>

      <div className="mt-8">
        <LoginForm />
      </div>

      <p className="mt-8 text-center text-sm text-[var(--pulse-text-secondary)]">
        Don't have an account?{" "}
        <Link
          to="/register"
          className="font-semibold text-[var(--pulse-primary-hover)] hover:underline"
        >
          Sign up
        </Link>
      </p>
    </div>
  );
}
