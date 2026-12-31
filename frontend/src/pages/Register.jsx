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
import { register } from "../store/authSlice";
import { getSafeNextPath } from "../utils/format";

export default function Register() {
  usePageTitle("Create account");
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { loading, error } = useSelector((state) => state.auth);
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    password: "",
  });
  const [localError, setLocalError] = useState(null);
  const submitRef = useGsapButton({ hoverScale: 1.015 });

  const next = getSafeNextPath(params.get("next"));
  const encodedNext = encodeURIComponent(next);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLocalError(null);
    const result = await dispatch(register(form));
    if (register.fulfilled.match(result)) navigate(next, { replace: true });
    else setLocalError(extractError(result.payload));
  };

  return (
    <AuthLayout
      title="Create account"
      subtitle="Sign up to shop and track your orders."
      error={
        localError || error ? (
          <ErrorState message={extractError(localError || error)} />
        ) : null
      }
      footer={
        <p className="text-center text-sm text-muted">
          Already have an account?{" "}
          <Link
            to={`/login?next=${encodedNext}`}
            className="font-semibold text-primary hover:underline"
          >
            Sign in
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="register-full-name"
            className="block text-sm font-semibold text-ink"
          >
            Full name
          </label>
          <input
            id="register-full-name"
            name="full_name"
            type="text"
            required
            autoComplete="name"
            value={form.full_name}
            onChange={(event) =>
              setForm({ ...form, full_name: event.target.value })
            }
            className={AUTH_INPUT_CLASS}
          />
        </div>

        <div>
          <label
            htmlFor="register-email"
            className="block text-sm font-semibold text-ink"
          >
            Email
          </label>
          <input
            id="register-email"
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
            htmlFor="register-phone"
            className="block text-sm font-semibold text-ink"
          >
            Phone <span className="font-normal text-muted">(optional)</span>
          </label>
          <input
            id="register-phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            value={form.phone}
            onChange={(event) =>
              setForm({ ...form, phone: event.target.value })
            }
            className={AUTH_INPUT_CLASS}
          />
        </div>

        <div>
          <label
            htmlFor="register-password"
            className="block text-sm font-semibold text-ink"
          >
            Password
          </label>
          <PasswordInput
            id="register-password"
            name="password"
            minLength="8"
            autoComplete="new-password"
            value={form.password}
            onChange={(event) =>
              setForm({ ...form, password: event.target.value })
            }
          />
          <p className="mt-1.5 text-xs text-muted">
            At least 8 characters, not too common or similar to your email.
          </p>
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
          {loading ? "Creating account..." : "Create account"}
        </Button>
      </form>
    </AuthLayout>
  );
}
