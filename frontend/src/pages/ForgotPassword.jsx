import Button from '../components/Button'

import { useState } from "react";

import { Link, useSearchParams } from "react-router-dom";

import { api, extractError } from "../api/client";
import AuthLayout, { AUTH_INPUT_CLASS } from "../components/AuthLayout";
import { CheckIcon } from "../components/Icons";
import { ErrorState } from "../components/StateViews";
import { useGsapButton } from "../hooks/useGsapButton";
import { usePageTitle } from "../hooks/usePageTitle";
import { getSafeNextPath } from "../utils/format";

export default function ForgotPassword() {
  usePageTitle("Forgot password");
  const [params] = useSearchParams();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(null);
  const submitRef = useGsapButton({ hoverScale: 1.015 });

  const next = getSafeNextPath(params.get("next"));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    setMessage("");
    try {
      const { data } = await api.post("/auth/password/forgot/", { email });
      setMessage(data.detail);
    } catch (err) {
      setError(extractError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Forgot password"
      subtitle="We will email you a link to set a new password."
      error={error ? <ErrorState message={error} /> : null}
      status={
        message ? (
          <div
            role="status"
            className="flex items-start gap-2.5 border border-success/35 bg-baltic-blue-900/40 p-3.5 text-sm text-steel-azure-300"
          >
            <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <span>{message}</span>
          </div>
        ) : null
      }
      footer={
        <Link
          to={`/login?next=${encodeURIComponent(next)}`}
          className="text-sm font-semibold text-primary hover:underline"
        >
          Back to sign in
        </Link>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="forgot-email"
            className="block text-sm font-semibold text-ink"
          >
            Email
          </label>
          <input
            id="forgot-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={AUTH_INPUT_CLASS}
          />
        </div>

        <Button
          ref={submitRef}
          type="submit"
          variant="primary"
          size="md"
          disabled={submitting}
          aria-busy={submitting}
          className="mt-2 w-full"
        >
          {submitting ? "Sending..." : "Send reset link"}
        </Button>
      </form>
    </AuthLayout>
  );
}
