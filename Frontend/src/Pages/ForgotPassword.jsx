import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LoaderCircle, Mail } from "lucide-react";
import * as AuthAPI from "../Redux/AuthAPI";
import {
  AuthLayout,
  Field,
  FormError,
  authFlow,
  getMessage,
  isEmail,
  isRouteNotFound,
  linkBtn,
  normalizeEmail,
  primaryBtn,
} from "../Pages/AuthUI";

export default function ForgotPassword() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState({ email: "", form: "" });
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;

    const value = normalizeEmail(email);

    if (!value)
      return setErrors({
        email: "Please enter your email address.",
        form: "",
      });

    if (!isEmail(value))
      return setErrors({
        email: "Enter a valid email address.",
        form: "",
      });

    setLoading(true);
    setErrors({ email: "", form: "" });
    setNotFound(false);

    try {
      const response = await AuthAPI.forgotPassword(value);
      const token = response.data?.token;

      if (!token) {
        return setErrors({
          email: "",
          form: "Could not start the reset. Please try again.",
        });
      }

      authFlow.save({ mode: "reset", email: value, token });

      navigate("/verify-otp", {
        replace: true,
        state: { message: "Reset code sent to your email." },
      });
    } catch (error) {
      const message = getMessage(
        error,
        "Unable to send the code. Please try again.",
      );

      if (isRouteNotFound(error)) {
        setErrors({
          email: "",
          form: "Password reset is not available right now (server route not found).",
        });
      } else if (error.response?.status === 404) {
        setNotFound(true);
        setErrors({
          email: "No account found with this email.",
          form: "",
        });
      } else if (error.response?.status === 403) {
        setNotFound(true);
        setErrors({ email: message, form: "" });
      } else if (/email|user|account/i.test(message)) {
        setErrors({ email: message, form: "" });
      } else {
        setErrors({ email: "", form: message });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div className="mx-auto flex w-full max-w-[390px] flex-col justify-center py-2 sm:max-w-[410px] sm:py-4">
        <div className="mb-5 text-center sm:mb-6">
          <p className="mb-1.5 text-xl font-extrabold leading-tight tracking-[0.16em] text-[#22D3EE] sm:mb-2 sm:text-2xl sm:tracking-[0.18em]">
            ACCOUNT HELP
          </p>

          <h1 className="text-lg font-extrabold leading-tight tracking-tight text-white sm:text-xl">
            Forgot Password
          </h1>

          <p className="mx-auto mt-3 max-w-[340px] text-[13px] leading-5 text-slate-400 sm:mt-4 sm:text-sm sm:leading-6">
            Enter your email to receive a 6-digit code to reset your password.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-2">
          <Field
            compact
            id="email"
            label="Email address"
            icon={Mail}
            type="email"
            autoComplete="email"
            placeholder="Enter your email address"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setErrors({ email: "", form: "" });
              setNotFound(false);
            }}
            disabled={loading}
            error={errors.email}
          />

          {notFound && (
            <p className="text-[11px] leading-5 text-slate-400 sm:text-xs">
              New here?
              <Link to="/register" className={`ml-1 ${linkBtn}`}>
                Create an account
              </Link>
            </p>
          )}

          <FormError message={errors.form} />

          <button
            type="submit"
            disabled={loading}
            className={`${primaryBtn} mt-2`}
          >
            {loading ? (
              <>
                <LoaderCircle
                  size={18}
                  className="animate-spin text-[#22D3EE]"
                />
                Sending code...
              </>
            ) : (
              "Send code"
            )}
          </button>
        </form>

        <p className="mt-5 text-center text-xs leading-5 text-slate-400 sm:mt-6 sm:text-sm">
          Remembered your password?
          <Link to="/login" className={`ml-1 ${linkBtn}`}>
            Sign in
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
