import LoginForm from "@/features/auth/components/LoginForm";
import { Link } from "react-router-dom";

export default function LoginPage() {
  return (
    <div>
      <div>
        <div className="text-center">
          <h2 className="text-4xl font-bold tracking-tight text-text">
            Welcome back
          </h2>
          <p className="mt-3 text-muted">
            Sign in to continue collaborating in real-time.
          </p>
        </div>

        <div className="mt-8">
          <LoginForm />
        </div>

        <p className="mt-8 text-center text-sm text-muted">
          {/* Don't have an account?{' '} */}
          <Link
            to="/register"
            className="font-semibold text-primary transition-colors hover:text-primaryHover"
          >
            Sign up
          </Link>
        </p>
      </div>
    </div>
  );
}
