import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema } from "../validation/loginSchema";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useLogin } from "../hooks/useLogin";
import Login2FAScreen from "./Login2FAScreen";

export default function LoginForm() {
  const location = useLocation();
  const [twoFactorData, setTwoFactorData] = useState(null);
  const [savedPassword, setSavedPassword] = useState("");
  const [unverifiedEmail, setUnverifiedEmail] = useState(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: location.state?.email || "",
      password: "",
    },
  });

  useEffect(() => {
    if (location.state?.email) {
      setValue("email", location.state.email);
    }
  }, [location.state?.email, setValue]);

  const loginMutation = useLogin({
    onRequires2FA: (data) => {
      setTwoFactorData(data);
    },
    onUnverifiedEmail: (data) => {
      setUnverifiedEmail(data.email);
    },
  });

  const onSubmit = (data) => {
    setSavedPassword(data.password);
    loginMutation.mutate(data);
  };

  if (twoFactorData) {
    return (
      <Login2FAScreen
        tempToken={twoFactorData.tempToken}
        password={savedPassword}
        onCancel={() => {
          setTwoFactorData(null);
          setSavedPassword("");
        }}
      />
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {unverifiedEmail && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200 animate-fadeIn">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <p className="font-semibold text-amber-300">
                Email Verification Required
              </p>
              <p className="text-amber-200/80">
                Your email address has not been verified yet. Check your inbox
                or request a new verification link.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setUnverifiedEmail(null)}
              className="text-amber-400 hover:text-white ml-2 text-sm font-bold"
              aria-label="Dismiss"
            >
              ✕
            </button>
          </div>
          <div className="mt-3">
            <Link
              to="/verify-email"
              state={{ email: unverifiedEmail }}
              className="inline-flex items-center text-xs font-semibold text-amber-300 underline hover:text-amber-100 transition-colors"
            >
              Resend verification link →
            </Link>
          </div>
        </div>
      )}

      <Input
        label="Email"
        type="email"
        autoComplete="email"
        {...register("email")}
        error={errors.email?.message}
      />
      <Input
        label="Password"
        type="password"
        autoComplete="current-password"
        {...register("password")}
        error={errors.password?.message}
      />
      <Button
        type="submit"
        className="w-full"
        disabled={loginMutation.isPending}
      >
        {loginMutation.isPending ? "Logging in..." : "Log in"}
      </Button>
    </form>
  );
}
