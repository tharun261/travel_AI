"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Compass,
  LockKeyhole,
  Mail,
  MapPin,
  UserRound,
} from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { useAuth } from "@/components/app-providers";
import { requestAuth, type AuthUser } from "@/lib/auth-api";
import { useTranslation } from "@/lib/translations";

type FormMode = "login" | "signup";
type Gender = AuthUser["gender"];

function calculateAge(birthDate: string): number | null {
  if (!birthDate) return null;
  const parsed = new Date(`${birthDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return null;
  const today = new Date();
  return (
    today.getFullYear() -
    parsed.getFullYear() -
    (today.getMonth() < parsed.getMonth() ||
    (today.getMonth() === parsed.getMonth() &&
      today.getDate() < parsed.getDate())
      ? 1
      : 0)
  );
}

function redirectAfterSignIn(router: ReturnType<typeof useRouter>) {
  const requestedPath = new URLSearchParams(window.location.search).get("next");
  const destination =
    requestedPath?.startsWith("/") && !requestedPath.startsWith("//")
      ? requestedPath
      : "/";
  router.replace(destination);
}

export default function LoginPage() {
  const router = useRouter();
  const { setUser } = useAuth();
  const { t } = useTranslation();
  const [mode, setMode] = useState<FormMode>("login");
  const [name, setName] = useState("");
  const [place, setPlace] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [gender, setGender] = useState<Gender>("prefer_not_to_say");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const age = useMemo(() => calculateAge(dateOfBirth), [dateOfBirth]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const currentUser =
        mode === "signup"
          ? await requestAuth<AuthUser>("signup", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                name,
                place,
                date_of_birth: dateOfBirth,
                gender,
                identifier,
                password,
              }),
            })
          : await requestAuth<AuthUser>("login", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ identifier, password }),
            });
      setUser(currentUser);
      redirectAfterSignIn(router);
    } catch (submitError) {
      const message =
        submitError instanceof Error
          ? submitError.message
          : "Authentication request failed.";
      setError(t(message));
    } finally {
      setSubmitting(false);
    }
  }

  function changeMode(nextMode: FormMode) {
    setMode(nextMode);
    setError(null);
  }

  return (
    <main className="ambient-background min-h-screen">
      <SiteHeader />
      <div className="mx-auto grid min-h-[calc(100vh-76px)] max-w-[1080px] items-center gap-8 px-5 py-10 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:py-14">
        <section className="relative hidden min-h-[520px] overflow-hidden rounded-[30px] bg-[#263d32] p-10 text-white shadow-[0_24px_70px_rgba(35,57,43,0.2)] lg:flex lg:flex-col lg:justify-between">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(ellipse_at_80%_12%,rgba(226,190,126,0.3),transparent_32%),radial-gradient(ellipse_at_15%_95%,rgba(116,155,119,0.42),transparent_40%),linear-gradient(145deg,#293b34_0%,#405f49_58%,#253b31_100%)]"
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-16 -right-10 size-80 rounded-full border border-white/10 bg-white/[0.04]"
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-4 right-16 size-48 rounded-full border border-white/10 bg-white/[0.04]"
          />
          <div className="relative">
            <Link href="/login" className="inline-flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-2xl bg-white/15">
                <Compass size={23} />
              </span>
              <span className="text-sm font-extrabold tracking-[-0.04em]">
                TRAVELMATE AI
              </span>
            </Link>
          </div>
          <div className="relative max-w-[400px]">
            <p className="text-xs font-bold tracking-[0.18em] text-[#d9e7d4]">
              {t("YOUR NEXT CHAPTER STARTS HERE")}
            </p>
            <h1 className="mt-4 text-[42px] font-semibold leading-[1.12] tracking-[-0.05em]">
              {t("Plan trips that feel like you.")}
            </h1>
            <p className="mt-4 text-sm leading-7 text-white/75">
              {t(
                "Keep your trip ideas together and pick up planning whenever inspiration finds you.",
              )}
            </p>
          </div>
          <p className="relative text-xs text-white/55">
            {t("Thoughtful trips start with a little curiosity.")}
          </p>
        </section>

        <section className="mx-auto w-full max-w-[470px] rounded-[26px] border border-[#e7e8df] bg-white p-6 shadow-[0_18px_55px_rgba(43,55,43,0.08)] sm:p-9">
          <div className="flex rounded-xl bg-[#f2f5ef] p-1">
            <button
              type="button"
              onClick={() => changeMode("login")}
              aria-pressed={mode === "login"}
              className={`flex-1 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
                mode === "login"
                  ? "bg-white text-[#355e4d] shadow-sm"
                  : "text-[#758073]"
              }`}
            >
              {t("Sign in")}
            </button>
            <button
              type="button"
              onClick={() => changeMode("signup")}
              aria-pressed={mode === "signup"}
              className={`flex-1 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
                mode === "signup"
                  ? "bg-white text-[#355e4d] shadow-sm"
                  : "text-[#758073]"
              }`}
            >
              {t("Create account")}
            </button>
          </div>

          <div className="mt-7">
            <p className="section-eyebrow">
              {mode === "signup"
                ? t("WELCOME TO TRAVELMATE")
                : t("WELCOME BACK TO TRAVELMATE")}
            </p>
            <h2 className="mt-2 text-[29px] font-semibold tracking-[-0.05em] text-[#28352d]">
              {mode === "signup"
                ? t("Create your account")
                : t("Welcome back")}
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#657267]">
              {mode === "signup"
                ? t("Tell us a little about yourself to get started.")
                : t("Sign in with your email or mobile number and password.")}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === "signup" && (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-xs font-semibold text-[#36463a]">
                    {t("Your name")}
                    <span className="relative mt-1.5 block">
                      <UserRound
                        size={15}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8b978b]"
                      />
                      <input
                        name="name"
                        autoComplete="name"
                        minLength={2}
                        maxLength={100}
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        required
                        className="h-11 w-full rounded-xl border border-[#dfe5dc] bg-white pl-9 pr-3 text-sm font-normal text-[#28352d] outline-none focus:border-[#8ca185] focus:ring-4 focus:ring-[#8ca185]/10"
                      />
                    </span>
                  </label>
                  <label className="block text-xs font-semibold text-[#36463a]">
                    {t("Your city or place")}
                    <span className="relative mt-1.5 block">
                      <MapPin
                        size={15}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8b978b]"
                      />
                      <input
                        name="place"
                        autoComplete="address-level2"
                        minLength={2}
                        maxLength={120}
                        value={place}
                        onChange={(event) => setPlace(event.target.value)}
                        required
                        className="h-11 w-full rounded-xl border border-[#dfe5dc] bg-white pl-9 pr-3 text-sm font-normal text-[#28352d] outline-none focus:border-[#8ca185] focus:ring-4 focus:ring-[#8ca185]/10"
                      />
                    </span>
                  </label>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-xs font-semibold text-[#36463a]">
                    {t("Date of birth")}
                    <input
                      name="date_of_birth"
                      type="date"
                      autoComplete="bday"
                      max={new Date().toISOString().slice(0, 10)}
                      value={dateOfBirth}
                      onChange={(event) => setDateOfBirth(event.target.value)}
                      required
                      className="mt-1.5 h-11 w-full rounded-xl border border-[#dfe5dc] bg-white px-3 text-sm font-normal text-[#28352d] outline-none focus:border-[#8ca185] focus:ring-4 focus:ring-[#8ca185]/10"
                    />
                  </label>
                  <label className="block text-xs font-semibold text-[#36463a]">
                    {t("Age")}
                    <input
                      value={age ?? ""}
                      readOnly
                      placeholder={t("Calculated from date of birth")}
                      aria-label={t("Age calculated from date of birth")}
                      className="mt-1.5 h-11 w-full rounded-xl border border-[#dfe5dc] bg-[#f7f8f4] px-3 text-sm font-normal text-[#6d786c] outline-none"
                    />
                  </label>
                </div>
                <label className="block text-xs font-semibold text-[#36463a]">
                  {t("Gender")}
                  <select
                    name="gender"
                    value={gender}
                    onChange={(event) => setGender(event.target.value as Gender)}
                    required
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#dfe5dc] bg-white px-3 text-sm font-normal text-[#28352d] outline-none focus:border-[#8ca185] focus:ring-4 focus:ring-[#8ca185]/10"
                  >
                    <option value="woman">{t("Woman")}</option>
                    <option value="man">{t("Man")}</option>
                    <option value="non_binary">{t("Non-binary")}</option>
                    <option value="prefer_not_to_say">
                      {t("Prefer not to say")}
                    </option>
                  </select>
                </label>
              </>
            )}

            <label className="block text-xs font-semibold text-[#36463a]">
              {t("Email or mobile number")}
              <span className="relative mt-1.5 block">
                <Mail
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8b978b]"
                />
                <input
                  name="identifier"
                  type="text"
                  inputMode="email"
                  autoComplete="username"
                  minLength={5}
                  maxLength={254}
                  placeholder={t("Email address or mobile with country code")}
                  value={identifier}
                  onChange={(event) => setIdentifier(event.target.value)}
                  required
                  className="h-11 w-full rounded-xl border border-[#dfe5dc] bg-white pl-9 pr-3 text-sm font-normal text-[#28352d] outline-none placeholder:text-[#a0a79e] focus:border-[#8ca185] focus:ring-4 focus:ring-[#8ca185]/10"
                />
              </span>
            </label>
            <label className="block text-xs font-semibold text-[#36463a]">
              {t("Password")}
              <span className="relative mt-1.5 block">
                <LockKeyhole
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8b978b]"
                />
                <input
                  name="password"
                  type="password"
                  autoComplete={
                    mode === "signup" ? "new-password" : "current-password"
                  }
                  minLength={mode === "signup" ? 8 : undefined}
                  maxLength={128}
                  placeholder={
                    mode === "signup"
                      ? t("At least 8 characters")
                      : t("Enter your password")
                  }
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  className="h-11 w-full rounded-xl border border-[#dfe5dc] bg-white pl-9 pr-3 text-sm font-normal text-[#28352d] outline-none placeholder:text-[#a0a79e] focus:border-[#8ca185] focus:ring-4 focus:ring-[#8ca185]/10"
                />
              </span>
            </label>

            {mode === "signup" && (
              <p className="text-[11px] leading-5 text-[#7b847a]">
                {t(
                  "Your password is protected with secure hashing. Your date of birth is used to calculate your age.",
                )}
              </p>
            )}

            {error && (
              <p
                role="alert"
                className="rounded-xl border border-[#ecd8d2] bg-[#fff9f6] px-4 py-3 text-xs leading-5 text-[#894d42]"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#355e4d] text-sm font-semibold text-white shadow-[0_9px_20px_rgba(53,94,77,0.18)] transition hover:bg-[#294b3d] disabled:cursor-wait disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#355e4d]"
            >
              {submitting
                ? t("Please wait…")
                : mode === "signup"
                  ? t("Create account")
                  : t("Sign in")}
              {!submitting && <ArrowRight size={16} />}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-[#81887e]">
            {mode === "signup"
              ? t("Already have an account?")
              : t("New to TravelMate?")}{" "}
            <button
              type="button"
              onClick={() => changeMode(mode === "signup" ? "login" : "signup")}
              className="font-semibold text-[#355e4d] hover:underline"
            >
              {mode === "signup" ? t("Sign in instead") : t("Create one")}
            </button>
          </p>
        </section>
      </div>
    </main>
  );
}
