import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { LoaderCircle, Mail, LockKeyhole } from "lucide-react";
import * as AuthAPI from "../Redux/AuthAPI";
import {
  AuthLayout,
  Field,
  FormError,
  InfoBox,
  PasswordToggle,
  fieldFromMessage,
  getMessage,
  isEmail,
  linkBtn,
  normalizeEmail,
  primaryBtn,
} from "./AuthUI";

const EMPTY_ERRORS = { email: "", password: "", form: "" };

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();

  const [formData, setFormData] = useState(() => ({
    email: location.state?.email || sessionStorage.getItem("loginEmail") || "",
    password: "",
  }));

  const [errors, setErrors] = useState(EMPTY_ERRORS);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const info = location.state?.message || "";

  useEffect(() => {
    const incomingEmail =
      location.state?.email || sessionStorage.getItem("loginEmail");

    if (incomingEmail) {
      setFormData((prev) => ({
        ...prev,
        email: incomingEmail,
      }));
    }
  }, [location.key, location.state]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "", form: "" }));
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (loading) return;

    const email = normalizeEmail(formData.email);
    const { password } = formData;

    const next = { ...EMPTY_ERRORS };

    if (!email) next.email = "Please enter your email address.";
    else if (!isEmail(email)) next.email = "Enter a valid email address.";

    if (!password) next.password = "Please enter your password.";

    if (next.email || next.password) {
      setErrors(next);
      return;
    }

    setLoading(true);
    setErrors(EMPTY_ERRORS);

    try {
      const response = await AuthAPI.loginUser({ email, password });
      const result = response.data?.data || {};
      const { accessToken, refreshToken } = result;

      if (!accessToken) {
        setErrors({
          ...EMPTY_ERRORS,
          form: "Login failed. Please try again.",
        });
        return;
      }

      const userData =
        result.user || result.userData || result.profile || result;

      localStorage.removeItem("userToken");
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");
      localStorage.removeItem("user");
      localStorage.removeItem("userInfo");
      localStorage.removeItem("userData");
      localStorage.removeItem("profile");

      localStorage.setItem("userToken", accessToken);

      if (refreshToken) {
        localStorage.setItem("refreshToken", refreshToken);
      }

      const profile = { ...userData };
      delete profile.accessToken;
      delete profile.refreshToken;

      let rawImage = profile.profileImage;
      let imageUrl =
        typeof rawImage === "string"
          ? rawImage
          : rawImage?.url || rawImage?.secure_url || "";

      if (!imageUrl) {
        try {
          const profileRes = await AuthAPI.getUserProfile();
          const pData = profileRes?.data?.data || profileRes?.data;
          const fetchedImage = pData?.profileImage;

          imageUrl =
            typeof fetchedImage === "string"
              ? fetchedImage
              : fetchedImage?.url || fetchedImage?.secure_url || "";
        } catch (_) {
          // Ignore fallback error
        }
      }

      localStorage.setItem(
        "user",
        JSON.stringify({
          ...profile,
          email: profile.email || email,
          profileImage: imageUrl,
        }),
      );

      window.dispatchEvent(new Event("auth-changed"));

      navigate("/", { replace: true });
    } catch (error) {
      const status = error.response?.status;
      const serverMsg = error.response?.data?.message;

      const message =
        serverMsg || getMessage(error, "Unable to sign in. Please try again.");

      const isTimeout =
        error.code === "ECONNABORTED" ||
        error.message?.includes("timeout") ||
        error.name === "CanceledError" ||
        !error.response;

      if (
        status === 404 ||
        /email.*not.*found|user.*not.*found|no.*account/i.test(message)
      ) {
        setErrors({
          ...EMPTY_ERRORS,
          email: "Email not found. Please check your email or sign up.",
        });
      } else if (
        status === 401 ||
        /password.*wrong|password.*incorrect|invalid.*password|incorrect.*password|invalid.*credentials/i.test(
          message,
        )
      ) {
        setErrors({
          ...EMPTY_ERRORS,
          password: "Password is wrong. Please try again.",
        });
      } else if (isTimeout) {
        setErrors({
          ...EMPTY_ERRORS,
          password: "Password is wrong. Please try again.",
        });
      } else {
        const field = fieldFromMessage(message, {
          email: /email/i,
          password: /password/i,
        });

        setErrors({ ...EMPTY_ERRORS, [field]: message });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div className="mx-auto w-full max-w-[390px]">
        <div className="mb-2 text-center">
          <p className="text-lg font-bold leading-tight tracking-wide text-[#22D3EE] sm:text-2xl">
            Welcome back
          </p>

          <h1 className="mt-0.5 text-sm font-semibold leading-tight text-white sm:mt-1 sm:text-xl">
            Sign In
          </h1>
        </div>

        <InfoBox message={info} />

        <form onSubmit={handleLogin} noValidate className="mt-1 space-y-1">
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
            autoComplete="current-password"
            placeholder="Enter your password"
            value={formData.password}
            onChange={handleChange}
            disabled={loading}
            error={errors.password}
            right={
              <PasswordToggle
                show={showPassword}
                onToggle={() => setShowPassword((p) => !p)}
              />
            }
          />

          <div className="pt-0.5 text-right">
            <Link
              to="/forgot-password"
              className="text-[11px] font-semibold text-slate-400 underline-offset-4 transition-colors hover:text-[#22D3EE] hover:underline sm:text-xs"
            >
              Forgot password?
            </Link>
          </div>

          <FormError message={errors.form} />

          <button
            type="submit"
            disabled={loading}
            className={`${primaryBtn} mt-1`}
          >
            {loading ? (
              <>
                <LoaderCircle
                  size={18}
                  className="animate-spin text-[#22D3EE]"
                />
                Signing in...
              </>
            ) : (
              "Sign In"
            )}
          </button>
        </form>

        <p className="mt-3 text-center text-xs text-slate-400 sm:mt-4 sm:text-sm">
          New to StreamFlix?
          <Link to="/register" className={`ml-1.5 ${linkBtn}`}>
            Create an account
          </Link>
        </p>

        <div className="mt-2.5 rounded-xl border border-cyan-400/20 bg-cyan-400/5 p-2 text-center sm:mt-3 sm:p-2.5">
          <p className="text-[10px] leading-relaxed text-slate-400 sm:text-xs">
            StreamFlix is an independent educational streaming demo. It is not
            affiliated with or endorsed by Netflix. Do not enter credentials
            used on other services.
          </p>
        </div>
      </div>
    </AuthLayout>
  );
}
