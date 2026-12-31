import Button from '../components/Button'

import { useState } from "react";

import { Link, useNavigate, useSearchParams } from "react-router-dom";

import { useDispatch, useSelector } from "react-redux";

import { extractError } from "../api/client";
import AuthLayout, {
  AUTH_INPUT_CLASS,
  PasswordInput,
} from "../components/AuthLayout";
import { ErrorState } from "../components/StateViews";
import { useGsapButton } from "../hooks/useGsapButton";
import { usePageTitle } from "../hooks/usePageTitle";
import { clearAuthError, login } from "../store/authSlice";
import { getSafeNextPath } from "../utils/format";

export default function Login() {
  usePageTitle("Sign in");
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { loading, error } = useSelector((state) => state.auth);
  const [form, setForm] = useState({ email: "", password: "" });
  const [localError, setLocalError] = useState(null);
  const submitRef = useGsapButton({ hoverScale: 1.015 });

  const next = getSafeNextPath(params.get("next"));
  const encodedNext = encodeURIComponent(next);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLocalError(null);
    dispatch(clearAuthError());
    const result = await dispatch(login(form));
    if (login.fulfilled.match(result)) navigate(next, { replace: true });
    else setLocalError(extractError(result.payload));
  };

  return (
    <AuthLayout
      title="Sign in"
      subtitle="Welcome back to SP Sports Trendz."
      error={
        localError || error ? (
          <ErrorState message={extractError(localError || error)} />
        ) : null
      }
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <Link
            to={`/forgot-password?next=${encodedNext}`}
            className="text-primary hover:underline"
          >
            Forgot password?
          </Link>
          <Link
            to={`/register?next=${encodedNext}`}
            className="font-semibold text-ink hover:underline"
          >
            Create account
          </Link>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="login-email"
            className="block text-sm font-semibold text-ink"
          >
            Email
          </label>
          <input
            id="login-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            value={form.email}
            onChange={(event) =>
              setForm({ ...form, email: event.target.value })
            }
            className={AUTH_INPUT_CLASS}
          />
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="block text-sm font-semibold text-ink"
          >
            Password
          </label>
          <PasswordInput
            id="login-password"
            name="password"
            autoComplete="current-password"
            value={form.password}
            onChange={(event) =>
              setForm({ ...form, password: event.target.value })
            }
          />
        </div>

        <Button
          ref={submitRef}
          type="submit"
          variant="primary"
          size="md"
          disabled={loading}
          aria-busy={loading}
          className="mt-2 w-full"
        >
          {loading ? "Signing in..." : "Sign in"}
        </Button>
      </form>
    </AuthLayout>
  );
}
