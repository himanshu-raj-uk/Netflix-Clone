import { useState } from "react";
import { Navigate } from "react-router-dom";
import { LoaderCircle, LockKeyhole } from "lucide-react";
import * as AuthAPI from "../Redux/AuthAPI";
import {
  AuthLayout,
  Field,
  FormError,
  InfoBox,
  PasswordToggle,
  getMessage,
  primaryBtn,
} from "./AuthUI";

const EMPTY_FORM = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

const EMPTY_ERRORS = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
  form: "",
};

export default function ChangePassword() {
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState(EMPTY_ERRORS);
  const [info, setInfo] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  if (!localStorage.getItem("userToken")) {
    return <Navigate to="/login" replace />;
  }

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "", form: "" }));
    setInfo("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;

    const { currentPassword, newPassword, confirmPassword } = formData;

    const next = { ...EMPTY_ERRORS };

    if (!currentPassword) {
      next.currentPassword = "Please enter your current password.";
    }

    if (!newPassword) {
      next.newPassword = "Please enter a new password.";
    } else if (newPassword.length < 8) {
      next.newPassword = "Password must be at least 8 characters.";
    } else if (newPassword === currentPassword) {
      next.newPassword =
        "New password must be different from current password.";
    }

    if (!confirmPassword) {
      next.confirmPassword = "Please confirm your new password.";
    } else if (confirmPassword !== newPassword) {
      next.confirmPassword = "Passwords do not match.";
    }

    if (Object.values(next).some(Boolean)) {
      return setErrors(next);
    }

    setLoading(true);
    setErrors(EMPTY_ERRORS);

    try {
      await AuthAPI.changePassword(currentPassword, newPassword);

      setFormData(EMPTY_FORM);
      setInfo("Password changed successfully.");
    } catch (error) {
      const message = getMessage(
        error,
        "Unable to change your password. Please try again.",
      );

      if (/current/i.test(message)) {
        setErrors({ ...EMPTY_ERRORS, currentPassword: message });
      } else if (/password/i.test(message)) {
        setErrors({ ...EMPTY_ERRORS, newPassword: message });
      } else {
        setErrors({ ...EMPTY_ERRORS, form: message });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div className="mx-auto flex w-full max-w-[410px] flex-col justify-center py-3 sm:py-5">
        <div className="mb-5 text-center sm:mb-7">
          <h1 className="text-xl font-extrabold leading-tight tracking-tight text-white sm:text-2xl">
            Change Password
          </h1>

          <p className="mx-auto mt-3 max-w-[350px] text-[13px] leading-5 text-slate-400 sm:mt-4 sm:text-sm sm:leading-6">
            Enter your current password, then choose a new one to keep your
            account secure.
          </p>
        </div>

        <InfoBox message={info} />

        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-2.5 sm:space-y-3"
        >
          <Field
            compact
            id="currentPassword"
            label="Current password"
            icon={LockKeyhole}
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Enter current password"
            value={formData.currentPassword}
            onChange={handleChange}
            disabled={loading}
            error={errors.currentPassword}
            right={
              <PasswordToggle
                show={showPassword}
                onToggle={() => setShowPassword((p) => !p)}
              />
            }
          />

          <Field
            compact
            id="newPassword"
            label="New password"
            icon={LockKeyhole}
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={formData.newPassword}
            onChange={handleChange}
            disabled={loading}
            error={errors.newPassword}
          />

          <Field
            compact
            id="confirmPassword"
            label="Confirm new password"
            icon={LockKeyhole}
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Re-enter new password"
            value={formData.confirmPassword}
            onChange={handleChange}
            disabled={loading}
            error={errors.confirmPassword}
          />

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
                Updating...
              </>
            ) : (
              "Change password"
            )}
          </button>
        </form>
      </div>
    </AuthLayout>
  );
}
