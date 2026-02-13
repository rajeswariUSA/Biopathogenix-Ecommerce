"use client";

import "./my-account.css";
import Link from "next/link";
import { useState } from "react";
import { API_BASE_URL } from "@/config/env";

type LoginState = {
  email: string;
  password: string;
  remember: boolean;
};

type RegisterState = {
  email: string;
  user_type: string;
  first_name: string;
  last_name: string;
  Company_name: string;
  Street_Address: string;
  Address_Line_2: string;
  Country_and_State: string;
  Town_City: string;
  Zip_Code: string;
  phone_number: string;
};

const US_STATES = [
  "Alabama",
  "Alaska",
  "Arizona",
  "Arkansas",
  "California",
  "Colorado",
  "Connecticut",
  "Delaware",
  "Florida",
  "Georgia",
  "Hawaii",
  "Idaho",
  "Illinois",
  "Indiana",
  "Iowa",
  "Kansas",
  "Kentucky",
  "Louisiana",
  "Maine",
  "Maryland",
  "Massachusetts",
  "Michigan",
  "Minnesota",
  "Mississippi",
  "Missouri",
  "Montana",
  "Nebraska",
  "Nevada",
  "New Hampshire",
  "New Jersey",
  "New Mexico",
  "New York",
  "North Carolina",
  "North Dakota",
  "Ohio",
  "Oklahoma",
  "Oregon",
  "Pennsylvania",
  "Rhode Island",
  "South Carolina",
  "South Dakota",
  "Tennessee",
  "Texas",
  "Utah",
  "Vermont",
  "Virginia",
  "Washington",
  "West Virginia",
  "Wisconsin",
  "Wyoming",
];

const parseErrorMessage = (payload: any, fallback: string) => {
  if (payload?.msg) return payload.msg;
  if (payload?.error) return payload.error;
  if (payload?.errors) {
    if (typeof payload.errors === "string") return payload.errors;
    if (typeof payload.errors === "object") {
      const firstKey = Object.keys(payload.errors)[0];
      const firstValue = payload.errors[firstKey];
      if (Array.isArray(firstValue)) return firstValue[0];
      if (typeof firstValue === "string") return firstValue;
    }
  }
  return fallback;
};

const DEFAULT_REGISTER: RegisterState = {
  email: "",
  user_type: "Laboratory(manually reviewed)",
  first_name: "",
  last_name: "",
  Company_name: "",
  Street_Address: "",
  Address_Line_2: "",
  Country_and_State: "",
  Town_City: "",
  Zip_Code: "",
  phone_number: "",
};

export default function LoginForm() {
  const [login, setLogin] = useState<LoginState>({
    email: "",
    password: "",
    remember: false,
  });
  const [register, setRegister] = useState<RegisterState>(DEFAULT_REGISTER);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [registerError, setRegisterError] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);
  const [registerLoading, setRegisterLoading] = useState(false);

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoginError(null);
    setLoginLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/superadmin/login/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: login.email,
          password: login.password,
        }),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(parseErrorMessage(payload, "Login failed"));
      }

      const accessToken = payload?.access_token;
      if (accessToken) {
        const expires = login.remember ? "; max-age=604800" : "";
        document.cookie = `access_token=${accessToken}; path=/${expires}`;
        localStorage.setItem("access_token", accessToken);
      }

      if (payload?.data) {
        localStorage.setItem("user_profile", JSON.stringify(payload.data));
      }

      window.location.href = "/my-account/dashboard";
    } catch (error) {
      setLoginError(error instanceof Error ? error.message : "Login failed");
    } finally {
      setLoginLoading(false);
    }
  };

  const handleRegister = async (event: React.FormEvent) => {
    event.preventDefault();
    setRegisterError(null);
    setRegisterLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/superadmin/signup/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(register),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(parseErrorMessage(payload, "Registration failed"));
      }

      setRegister(DEFAULT_REGISTER);
      alert("Registration submitted. Check your email for the password.");
    } catch (error) {
      setRegisterError(error instanceof Error ? error.message : "Registration failed");
    } finally {
      setRegisterLoading(false);
    }
  };

  return (
    <section className="my-account-page">
      <div className="account-container">

        {/* Page Title */}
        <h1 className="account-title">My Account</h1>

        <div className="account-grid">

          {/* ================= LOGIN ================= */}
          <form className="account-card" onSubmit={handleLogin}>

            <h3 className="account-section-title">LOGIN</h3>

            {/* Google Button */}
            <button className="google-btn">
              {/* Google SVG */}
              <svg width="18" height="18" viewBox="0 0 48 48">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
              </svg>

              <span>Sign in with Google</span>
            </button>

            {/* Username */}
            <div className="form-group">
              <label>USERNAME OR EMAIL ADDRESS *</label>
              <input
                type="email"
                value={login.email}
                onChange={(event) =>
                  setLogin((prev) => ({ ...prev, email: event.target.value }))
                }
                required
              />
            </div>

            {/* Password */}
            <div className="form-group">
              <label>PASSWORD *</label>
              <input
                type="password"
                value={login.password}
                onChange={(event) =>
                  setLogin((prev) => ({ ...prev, password: event.target.value }))
                }
                required
              />
            </div>

            {/* Remember */}
            <div className="remember-row">
              <input
                type="checkbox"
                checked={login.remember}
                onChange={(event) =>
                  setLogin((prev) => ({ ...prev, remember: event.target.checked }))
                }
              />
              <span>Remember me</span>
            </div>

            {loginError && <p className="text-red-600 text-sm">{loginError}</p>}

            <button className="primary-btn lost-btn" type="submit" disabled={loginLoading}>
              {loginLoading ? "LOGGING IN..." : "LOG IN"}
            </button>

            <div className="forgot-link mt-3">
              <Link
                href="/my-account/lost-password/"
                className="forgot-link mt-3 inline-block"
                style={{ color: "#0C86D1", fontSize: "medium" }}
              >
                Lost your password?
              </Link>
            </div>
          </form>

          {/* ================= REGISTER ================= */}
          <form className="account-card" onSubmit={handleRegister}>

            <h3 className="account-section-title">REGISTER</h3>

            <div className="form-group">
              <label>EMAIL ADDRESS *</label>
              <input
                type="email"
                value={register.email}
                onChange={(event) =>
                  setRegister((prev) => ({ ...prev, email: event.target.value }))
                }
                required
              />
            </div>

            <p className="helper-text">
              A link to set a new password will be sent to your email address.
            </p>

            <div className="form-group">
              <label>USER TYPE *</label>
              <select
                value={register.user_type}
                onChange={(event) =>
                  setRegister((prev) => ({ ...prev, user_type: event.target.value }))
                }
              >
                <option>Laboratory(manually reviewed)</option>
              </select>
            </div>

            <div className="form-group">
              <label>FIRST NAME *</label>
              <input
                value={register.first_name}
                onChange={(event) =>
                  setRegister((prev) => ({ ...prev, first_name: event.target.value }))
                }
                required
              />
            </div>

            <div className="form-group">
              <label>LAST NAME *</label>
              <input
                value={register.last_name}
                onChange={(event) =>
                  setRegister((prev) => ({ ...prev, last_name: event.target.value }))
                }
                required
              />
            </div>

            <div className="form-group">
              <label>COMPANY NAME *</label>
              <input
                value={register.Company_name}
                onChange={(event) =>
                  setRegister((prev) => ({ ...prev, Company_name: event.target.value }))
                }
                required
              />
            </div>

            <div className="form-group">
              <label>STREET ADDRESS *</label>
              <input
                value={register.Street_Address}
                onChange={(event) =>
                  setRegister((prev) => ({ ...prev, Street_Address: event.target.value }))
                }
                required
              />
            </div>

            <div className="form-group">
              <label>ADDRESS LINE 2</label>
              <input
                value={register.Address_Line_2}
                onChange={(event) =>
                  setRegister((prev) => ({ ...prev, Address_Line_2: event.target.value }))
                }
              />
            </div>

            <div className="form-group">
              <label>COUNTRY AND STATE *</label>
              <select
                value={register.Country_and_State}
                onChange={(event) =>
                  setRegister((prev) => ({ ...prev, Country_and_State: event.target.value }))
                }
                required
              >
                <option value="">Select</option>
                {US_STATES.map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>TOWN / CITY *</label>
              <input
                value={register.Town_City}
                onChange={(event) =>
                  setRegister((prev) => ({ ...prev, Town_City: event.target.value }))
                }
                required
              />
            </div>

            <div className="form-group">
              <label>POSTCODE / ZIP *</label>
              <input
                value={register.Zip_Code}
                onChange={(event) =>
                  setRegister((prev) => ({ ...prev, Zip_Code: event.target.value }))
                }
                required
              />
            </div>

            <div className="form-group">
              <label>PHONE NUMBER *</label>
              <input
                value={register.phone_number}
                onChange={(event) =>
                  setRegister((prev) => ({ ...prev, phone_number: event.target.value }))
                }
                required
              />
            </div>

            <p className="privacy-text">
              Your personal data will be used to support your experience throughout this website,
              to manage access to your account, and for other purposes described in our{" "}
              <Link href="/privacy-policy" className="inline-block">
                <span>privacy policy</span>
              </Link>.
            </p>


            {registerError && <p className="text-red-600 text-sm">{registerError}</p>}

            <button className="primary-btn lost-btn" type="submit" disabled={registerLoading}>
              {registerLoading ? "REGISTERING..." : "REGISTER"}
            </button>
          </form>

        </div>
      </div>
    </section>
  );
}
