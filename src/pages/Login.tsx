import { FormEvent, useEffect, useState } from "react"
import { Link, useLocation, useNavigate } from "react-router"
import { useTranslation } from "react-i18next"
import {
  ShieldCheck,
  Zap,
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Loader2,
  Globe,
  Store,
  BarChart3,
} from "lucide-react"
import { requestLogin, requestPasswordReset } from "@/service/auth"
import { Button } from "@/components/ui"
import { tutorialService } from "@/features/tutorials/services/tutorialService"
import { getApiErrorMessage } from "@/hook/apiError"
import largeLogo from "@/assets/LargeNova.png"
import novaSign from "@/assets/NovaSign.png"
import loginPhoto from "@/assets/login.jpg"

const OAUTH_ERROR_KEYS: Record<string, string> = {
  oauth_denied: "oauthCancelled",
  OAUTH_ACCOUNT_EXISTS: "oauthAccountExists",
  OAUTH_ACCOUNT_INACTIVE: "oauthAccountInactive",
  OAUTH_EMAIL_REQUIRED: "oauthEmailRequired",
  OAUTH_NOT_CONFIGURED: "oauthNotConfigured",
}

const GoogleIcon = () => (
  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24">
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.75h3.56c2.08-1.92 3.28-4.74 3.28-8.08Z" />
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.67l-3.56-2.75c-.98.66-2.24 1.06-3.72 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z" />
    <path fill="#FBBC05" d="M5.84 14.11a6.6 6.6 0 0 1 0-4.22V7.05H2.18a11 11 0 0 0 0 9.9l3.66-2.84Z" />
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A10.5 10.5 0 0 0 12 1 11 11 0 0 0 2.18 7.05l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38Z" />
  </svg>
)

const FacebookIcon = () => (
  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24">
    <path fill="#1877F2" d="M24 12a12 12 0 1 0-13.88 11.85v-8.38H7.08V12h3.04V9.36c0-3.01 1.79-4.67 4.53-4.67 1.31 0 2.68.23 2.68.23V7.8h-1.51c-1.49 0-1.96.93-1.96 1.88V12h3.33l-.53 3.47h-2.8v8.38A12 12 0 0 0 24 12Z" />
  </svg>
)

const oauthStartUrl = (provider: "google" | "facebook") => {
  const base = (import.meta.env.VITE_API_URL || window.location.origin).replace(/\/+$/, "")
  const url = new URL(`${base}/auth/oauth/${provider}/start`)
  url.searchParams.set("success_redirect", `${window.location.origin}/dashboard`)
  url.searchParams.set("failure_redirect", `${window.location.origin}/login`)
  return url.toString()
}

const inputClass =
  "w-full min-w-0 rounded-xl border border-border bg-background py-2.5 pr-3.5 pl-10 text-sm text-foreground transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"

const Login = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { t, i18n } = useTranslation()

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [rememberMe, setRememberMe] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [identifier, setIdentifier] = useState("")
  const [password, setPassword] = useState("")
  const [resetMode, setResetMode] = useState(false)
  const [resetLoading, setResetLoading] = useState(false)
  const [resetSent, setResetSent] = useState(false)

  const from =
    (location.state as { from?: { pathname?: string } } | null)?.from
      ?.pathname ?? "/dashboard"

  useEffect(() => {
    const code = new URLSearchParams(location.search).get("oauth_error")
    if (!code) return
    setError(t(OAUTH_ERROR_KEYS[code] ?? "oauthFailed"))
    navigate("/login", { replace: true, state: location.state })
  }, [location.search, location.state, navigate, t])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (loading) return
    if (!identifier.trim() || !password) {
      setError("Veuillez renseigner votre identifiant et votre mot de passe.")
      return
    }

    try {
      setLoading(true)
      setError("")
      await requestLogin(identifier.trim(), password, rememberMe)
      tutorialService.startNewLoginSession()
      navigate(from, { replace: true })
    } catch (err) {
      setError(getApiErrorMessage(err, t("invalidCredentials") || "Identifiants invalides"))
    } finally {
      setLoading(false)
    }
  }

  const handleReset = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (resetLoading) return
    setError("")
    try {
      setResetLoading(true)
      await requestPasswordReset(identifier.trim())
      setResetSent(true)
    } catch (err) {
      setError(getApiErrorMessage(err, "Impossible d’envoyer les instructions de réinitialisation."))
    } finally {
      setResetLoading(false)
    }
  }

  const toggleLanguage = () => void i18n.changeLanguage(i18n.language === "fr" ? "en" : "fr")

  return (
    <main className="relative flex min-h-[100dvh] w-full flex-col overflow-x-hidden bg-background">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(37,99,235,0.10),transparent_38%),radial-gradient(circle_at_bottom_right,rgba(16,185,129,0.08),transparent_36%)]"
      />

      <div className="relative mx-auto flex w-full max-w-[1040px] flex-1 flex-col px-4 py-5 sm:px-6 sm:py-8">
        {/* Mobile brand bar */}
        <div className="mb-5 flex items-center justify-between gap-3 lg:hidden">
          <Link to="/login" aria-label="Nova Market" className="flex min-w-0 items-center">
            <img src={largeLogo} alt="Nova Market" className="h-7 w-auto max-w-[180px] object-contain sm:h-8" />
          </Link>
          <button
            type="button"
            onClick={toggleLanguage}
            className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-[11px] font-semibold text-muted-foreground transition-colors hover:text-foreground"
            aria-label="Changer de langue"
          >
            <Globe size={13} aria-hidden="true" />
            {i18n.language.toUpperCase()}
          </button>
        </div>

        <div className="my-auto grid w-full min-w-0 overflow-hidden rounded-3xl border border-border/80 bg-card shadow-[0_30px_80px_-30px_rgba(15,23,42,0.35)] lg:grid-cols-[1.05fr_0.95fr]">
          {/* Brand panel (desktop) */}
          <aside className="relative hidden flex-col justify-between overflow-hidden bg-slate-950 p-10 text-white lg:flex">
            <div
              aria-hidden="true"
              className="absolute inset-0"
              style={{
                backgroundImage: `linear-gradient(160deg, rgba(15,23,42,0.82) 0%, rgba(30,64,175,0.72) 48%, rgba(2,6,23,0.92) 100%), url("${loginPhoto}")`,
                backgroundSize: "cover",
                backgroundPosition: "center",
              }}
            />
            <div aria-hidden="true" className="absolute -top-24 -left-24 size-72 rounded-full bg-white/10 blur-2xl" />
            <div aria-hidden="true" className="absolute -right-24 -bottom-24 size-72 rounded-full bg-emerald-400/15 blur-2xl" />

            <div className="relative z-10">
              <div className="inline-flex items-center rounded-2xl bg-white px-3 py-2 shadow-[0_12px_30px_-12px_rgba(0,0,0,0.5)]">
                <img src={largeLogo} alt="Nova Market" className="h-8 w-auto object-contain" />
              </div>

              <div className="mt-12 space-y-4">
                <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold tracking-wider uppercase backdrop-blur-xs">
                  Espace Commerçant
                </span>

                <h2 className="font-display text-[clamp(28px,2.6vw,36px)] leading-tight font-black break-words">
                  Développez vos ventes à Madagascar en toute simplicité.
                </h2>

                <p className="max-w-[360px] text-sm leading-relaxed font-normal text-white/80">
                  Pilotez vos commandes en temps réel, optimisez vos stocks et fidélisez vos clients depuis votre console marchande unifiée.
                </p>
              </div>
            </div>

            <div className="relative z-10 flex items-end justify-between gap-4 border-t border-white/15 pt-8">
              <div className="space-y-3">
                {[
                  { icon: ShieldCheck, label: "Reversements sécurisés Mvola, Orange Money & Banque" },
                  { icon: Zap, label: "Expéditions fluides et notifications en temps réel" },
                  { icon: BarChart3, label: "Analyses claires pour piloter votre activité" },
                ].map(({ icon: Icon, label }) => (
                  <div key={label} className="flex items-center gap-3 text-xs text-white/90">
                    <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-white/10">
                      <Icon size={14} aria-hidden="true" />
                    </div>
                    <span className="min-w-0 break-words">{label}</span>
                  </div>
                ))}
              </div>
              <span className="inline-flex shrink-0 items-center rounded-xl bg-white/90 px-2.5 py-1.5">
                <img src={novaSign} alt="" aria-hidden="true" className="h-6 w-auto object-contain" />
              </span>
            </div>
          </aside>

          {/* Form panel */}
          <div className="flex min-w-0 flex-col justify-center p-5 sm:p-8 lg:p-10">
            <div className="mb-6 flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary">
                <Store size={12} aria-hidden="true" />
                {t("sellerPortal")}
              </span>
              <button
                type="button"
                onClick={toggleLanguage}
                className="hidden min-h-9 items-center gap-1.5 rounded-full border border-border px-3 text-[11px] font-semibold text-muted-foreground transition-colors hover:text-foreground lg:inline-flex"
                aria-label="Changer de langue"
              >
                <Globe size={13} aria-hidden="true" />
                {i18n.language.toUpperCase()}
              </button>
            </div>

            <div className="mb-6">
              <h1 className="font-display text-[clamp(24px,2.4vw,30px)] leading-tight font-extrabold tracking-tight break-words text-foreground">
                {resetMode ? "Mot de passe oublié" : t("sellerPortal")}
              </h1>
              <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
                {resetMode
                  ? "Saisissez votre e-mail ou téléphone. Nous vous enverrons les instructions de réinitialisation."
                  : t("loginDescription")}
              </p>
            </div>

            {error && (
              <div
                role="alert"
                aria-live="assertive"
                className="mb-5 rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-xs leading-5 font-semibold text-rose-600 animate-fade-in dark:text-rose-400"
              >
                {error}
              </div>
            )}

            {resetMode ? (
              resetSent ? (
                <div className="space-y-4">
                  <div
                    role="status"
                    className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-xs leading-relaxed text-emerald-700 dark:text-emerald-300"
                  >
                    Si un compte correspond à ces informations, un message de réinitialisation vient d’être envoyé. Vérifiez votre boîte e-mail ou vos SMS.
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="md"
                    className="w-full"
                    onClick={() => {
                      setResetMode(false)
                      setResetSent(false)
                    }}
                  >
                    <ArrowLeft size={15} aria-hidden="true" />
                    Retour à la connexion
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleReset} className="space-y-4">
                  <div className="min-w-0">
                    <label className="mb-1.5 block text-xs font-semibold text-foreground" htmlFor="reset-identifier">
                      {t("emailOrPhone")}
                    </label>
                    <div className="relative flex min-w-0 items-center">
                      <Mail size={15} className="pointer-events-none absolute left-3 text-muted-foreground" aria-hidden="true" />
                      <input
                        id="reset-identifier"
                        name="identifier"
                        type="text"
                        value={identifier}
                        onChange={(event) => setIdentifier(event.target.value)}
                        autoComplete="username"
                        placeholder={t("emailOrPhonePlaceholder")}
                        className={inputClass}
                        required
                      />
                    </div>
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    loading={resetLoading}
                    className="mt-2 w-full"
                  >
                    {resetLoading ? (
                      <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                    ) : (
                      <ArrowRight size={15} aria-hidden="true" />
                    )}
                    <span>Envoyer les instructions</span>
                  </Button>

                  <button
                    type="button"
                    onClick={() => { setResetMode(false); setError(""); }}
                    className="inline-flex min-h-10 w-full items-center justify-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground"
                  >
                    <ArrowLeft size={14} aria-hidden="true" /> Retour à la connexion
                  </button>
                </form>
              )
            ) : (
              <>
                <div className="mb-5 space-y-2.5">
                  <a
                    href={oauthStartUrl("google")}
                    className="flex min-h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-border bg-background px-4 py-2.5 text-sm font-semibold text-foreground no-underline transition-colors hover:border-primary hover:bg-primary/[0.03]"
                  >
                    <GoogleIcon />
                    <span className="min-w-0 truncate">{t("continueWithGoogle")}</span>
                  </a>
                  <a
                    href={oauthStartUrl("facebook")}
                    className="flex min-h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-border bg-background px-4 py-2.5 text-sm font-semibold text-foreground no-underline transition-colors hover:border-primary hover:bg-primary/[0.03]"
                  >
                    <FacebookIcon />
                    <span className="min-w-0 truncate">{t("continueWithFacebook")}</span>
                  </a>
                  <div className="flex items-center gap-3 py-1 text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                    <span className="h-px flex-1 bg-border" />
                    <span>{t("or")}</span>
                    <span className="h-px flex-1 bg-border" />
                  </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="min-w-0">
                    <label className="mb-1.5 block text-xs font-semibold text-foreground" htmlFor="identifier">
                      {t("emailOrPhone")}
                    </label>
                    <div className="relative flex min-w-0 items-center">
                      <Mail size={15} className="pointer-events-none absolute left-3 text-muted-foreground" aria-hidden="true" />
                      <input
                        id="identifier"
                        name="identifier"
                        type="text"
                        value={identifier}
                        onChange={(event) => setIdentifier(event.target.value)}
                        autoComplete="username"
                        placeholder={t("emailOrPhonePlaceholder")}
                        className={inputClass}
                        required
                        disabled={loading}
                      />
                    </div>
                  </div>

                  <div className="min-w-0">
                    <label className="mb-1.5 block text-xs font-semibold text-foreground" htmlFor="password">
                      {t("password")}
                    </label>
                    <div className="relative flex min-w-0 items-center">
                      <Lock size={15} className="pointer-events-none absolute left-3 text-muted-foreground" aria-hidden="true" />
                      <input
                        id="password"
                        name="password"
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        autoComplete="current-password"
                        placeholder={t("passwordPlaceholder")}
                        className={`${inputClass} pr-11`}
                        required
                        disabled={loading}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((value) => !value)}
                        className="absolute right-2 grid size-8 cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                        aria-label={showPassword ? t("hidePassword") : t("showPassword")}
                        aria-pressed={showPassword}
                      >
                        {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground select-none">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(event) => setRememberMe(event.target.checked)}
                        className="size-4 rounded border-border text-primary focus:ring-primary/20"
                      />
                      <span>{t("rememberMe")}</span>
                    </label>

                    <button
                      type="button"
                      onClick={() => { setResetMode(true); setResetSent(false); setError(""); }}
                      className="min-h-9 text-xs font-medium text-primary hover:underline"
                    >
                      Mot de passe oublié ?
                    </button>
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    loading={loading}
                    className="mt-1 w-full"
                    disabled={loading}
                  >
                    <span>{loading ? t("loggingIn") : t("login")}</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </Button>
                </form>
              </>
            )}
          </div>
        </div>

        <p className="mt-5 text-center text-[11px] text-muted-foreground">
          © {new Date().getFullYear()} Nova Market · {t("sellerPortal")}
        </p>
      </div>
    </main>
  )
}
export default Login
