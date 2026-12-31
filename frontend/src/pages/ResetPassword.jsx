import Button from '../components/Button'

import { useState } from "react";

import { Link, useSearchParams } from "react-router-dom";

import { api, extractError } from "../api/client";
import AuthLayout, { PasswordInput } from "../components/AuthLayout";
import { CheckIcon } from "../components/Icons";
import { ErrorState } from "../components/StateViews";
import { useGsapButton } from "../hooks/useGsapButton";
import { usePageTitle } from "../hooks/usePageTitle";

export default function ResetPassword() {
  usePageTitle("Reset password");
  const [params] = useSearchParams();
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(null);
  const submitRef = useGsapButton({ hoverScale: 1.015 });

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const { data } = await api.post("/auth/password/reset/", {
        uid: params.get("uid") || "",
        token: params.get("token") || "",
        new_password: password,
      });
      setMessage(data.detail);
    } catch (err) {
      setError(extractError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Reset password"
      subtitle={
        message
          ? "Your password has been updated."
          : "Choose a strong new password for your account."
      }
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
        message ? (
          <Link
            to="/login"
            className="inline-flex min-h-10 items-center bg-ink px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary"
          >
            Sign in now
          </Link>
        ) : (
          <Link
            to="/login"
            className="text-sm font-semibold text-primary hover:underline"
          >
            Back to sign in
          </Link>
        )
      }
    >
      {!message && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="reset-password"
              className="block text-sm font-semibold text-ink"
            >
              New password
            </label>
            <PasswordInput
              id="reset-password"
              name="new_password"
              minLength="8"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            <p className="mt-1.5 text-xs text-muted">At least 8 characters.</p>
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
            {submitting ? "Saving..." : "Reset password"}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
