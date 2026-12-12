import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LoaderCircle, Mail, LockKeyhole, User } from "lucide-react";
import * as AuthAPI from "../Redux/AuthAPI";
import {
  AuthLayout,
  Field,
  FormError,
  Heading,
  PasswordToggle,
  authFlow,
  fieldFromMessage,
  getMessage,
  isEmail,
  linkBtn,
  normalizeEmail,
  primaryBtn,
} from "./AuthUI";

const EMPTY_ERRORS = {
  name: "",
  email: "",
  password: "",
  confirmPassword: "",
  form: "",
};

export default function Register() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [errors, setErrors] = useState(EMPTY_ERRORS);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { id, value } = e.target;
    setFormData((prev) => ({ ...prev, [id]: value }));
  };

  const goToOtp = (token, email, message = "") => {
    authFlow.save({ mode: "register", email, token });
    navigate("/verify-otp", { replace: true, state: { message } });
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (loading) return;

    const name = formData.name.trim();
    const email = normalizeEmail(formData.email);
    const { password, confirmPassword } = formData;
    const next = { ...EMPTY_ERRORS };

    if (!name) next.name = "Please enter your name.";
    else if (name.length < 3) next.name = "Name must be at least 3 characters.";
    else if (name.length > 50)
      next.name = "Name must be 50 characters or less.";

    if (!email) next.email = "Please enter your email address.";
    else if (!isEmail(email)) next.email = "Enter a valid email address.";

    if (!password) next.password = "Please create a password.";
    else if (password.length < 6 || password.length > 20)
      next.password = "Password must be 6 to 20 characters.";

    if (confirmPassword !== password)
      next.confirmPassword = "Passwords do not match.";

    if (Object.values(next).some(Boolean)) return setErrors(next);

    setLoading(true);
    setErrors(EMPTY_ERRORS);

    try {
      const response = await AuthAPI.registerUser({ name, email, password });

      goToOtp(
        response.data?.verificationToken,
        response.data?.data?.email || email,
      );
    } catch (error) {
      const data = error.response?.data;

      if (error.response?.status === 503 && data?.verificationToken) {
        return goToOtp(
          data.verificationToken,
          data.data?.email || email,
          data.message,
        );
      }

      const message = getMessage(
        error,
        "Unable to create your account. Please try again.",
      );

      const field = fieldFromMessage(message, {
        email: /email/i,
        password: /password/i,
        name: /name/i,
      });

      if (field === "email" && /already|registered|exist/i.test(message)) {
        setErrors({
          ...EMPTY_ERRORS,
          email: "This email is already registered. Please sign in.",
        });
      } else {
        setErrors({ ...EMPTY_ERRORS, [field]: message });
      }
    } finally {
      setLoading(false);
    }
  };

  const toggle = (
    <PasswordToggle
      show={showPassword}
      onToggle={() => setShowPassword((p) => !p)}
    />
  );

  return (
    <AuthLayout wide>
      <div className="mx-auto w-full max-w-[410px]">
        <div className="mb-2 text-center sm:mb-4">
          <Heading compact eyebrow="Join us" title="Create Account" />
        </div>

        <form
          onSubmit={handleRegister}
          noValidate
          className="space-y-0.5 sm:space-y-1.5"
        >
          <Field
            compact
            id="name"
            label="Full name"
            icon={User}
            type="text"
            autoComplete="name"
            placeholder="Enter your name"
            value={formData.name}
            onChange={handleChange}
            disabled={loading}
            error={errors.name}
          />

          <Field
            compact
            id="email"
            label="Email address"
            icon={Mail}
            type="email"
            autoComplete="email"
            placeholder="Enter your email address"
            value={formData.email}
            onChange={handleChange}
            disabled={loading}
            error={errors.email}
          />

          <Field
            compact
            id="password"
            label="Password"
            icon={LockKeyhole}
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Create password"
            value={formData.password}
            onChange={handleChange}
            disabled={loading}
            error={errors.password}
            right={toggle}
          />

          <Field
            compact
            id="confirmPassword"
            label="Confirm password"
            icon={LockKeyhole}
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Re-enter password"
            value={formData.confirmPassword}
            onChange={handleChange}
            disabled={loading}
            error={errors.confirmPassword}
          />

          <FormError message={errors.form} />

          <button
            type="submit"
            disabled={loading}
            className={`${primaryBtn} mt-1.5 sm:mt-2`}
          >
            {loading ? (
              <>
                <LoaderCircle
                  size={18}
                  className="animate-spin text-[#22D3EE]"
                />
                Creating account...
              </>
            ) : (
              "Sign Up"
            )}
          </button>
        </form>

        <p className="mt-2.5 text-center text-xs text-slate-400 sm:mt-4 sm:text-sm">
          Already have an account?
          <Link to="/login" className={`ml-1.5 ${linkBtn}`}>
            Sign in
          </Link>
        </p>

        <div className="mt-2 rounded-xl border border-cyan-400/20 bg-cyan-400/5 p-2 sm:mt-3 sm:p-2.5">
          <p className="text-center text-[10px] leading-relaxed text-slate-400 sm:text-xs">
            Independent StreamFlix demo. Use a unique password that you do not
            use on other websites. Not affiliated with Netflix.
          </p>
        </div>
      </div>
    </AuthLayout>
  );
}
