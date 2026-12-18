import { useCallback, useEffect, useState } from "react"
import { isAxiosError } from "axios"
import {
  Lock,
  Smartphone,
  Laptop,
  Download,
  FileText,
  ShieldCheck,
  KeyRound,
  Loader2,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Eye,
  EyeOff,
  Mail,
  Phone,
} from "lucide-react"
import {
  Card,
  CardHeader,
  CardTitle,
  CardBody,
  Button,
  Badge,
} from "@/components/ui"
import { getApiErrorMessage } from "@/hook/apiError"
import {
  changeAccountPassword,
  checkAccountDataExport,
  disableAccountTwoFactor,
  getAccountConsents,
  getAccountSecurity,
  getAccountSessions,
  regenerateAccountRecoveryCodes,
  requestAccountDataExport,
  revokeAccountSession,
  revokeOtherAccountSessions,
  sendAccountSudoCode,
  setupAccountTwoFactor,
  updateAccountConsents,
  verifyAccountSudoCode,
  verifyAccountTwoFactor,
  type AccountConsents,
  type AccountSecurity,
  type AccountSession,
  type TwoFactorSetup,
} from "@/service/account"

const formatDate = (value: string | null | undefined) => {
  if (!value) return "Non renseigné"
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return "Non renseigné"
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(parsed)
}

const isSudoRequired = (error: unknown) => {
  if (!isAxiosError(error)) return false
  const status = error.response?.status
  if (status !== 401 && status !== 403) return false
  return /sudo/i.test(JSON.stringify(error.response?.data ?? ""))
}

export const SecurityTab = ({
  showToast,
}: {
  showToast: (msg: string) => void
}) => {
  const [security, setSecurity] = useState<AccountSecurity | null>(null)
  const [sessions, setSessions] = useState<AccountSession[]>([])
  const [consents, setConsents] = useState<AccountConsents>({
    marketings: false,
    analytics: false,
    personnalization: false,
  })
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const [passwordForm, setPasswordForm] = useState({ next: "", confirm: "" })
  const [showPassword, setShowPassword] = useState(false)
  const [passwordBusy, setPasswordBusy] = useState(false)

  const [twoFactorSetup, setTwoFactorSetup] = useState<TwoFactorSetup | null>(null)
  const [twoFactorCode, setTwoFactorCode] = useState("")
  const [twoFactorBusy, setTwoFactorBusy] = useState(false)
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([])
  const [sessionBusyId, setSessionBusyId] = useState<string | null>(null)
  const [revokeAllBusy, setRevokeAllBusy] = useState(false)

  const [exportBusy, setExportBusy] = useState(false)
  const [exportInfo, setExportInfo] = useState<string | null>(null)

  const [consentsSaving, setConsentsSaving] = useState(false)

  const [sudoAction, setSudoAction] = useState<(() => Promise<void>) | null>(null)
  const [sudoChannel, setSudoChannel] = useState<"email" | "phone">("email")
  const [sudoCode, setSudoCode] = useState("")
  const [sudoCodeSent, setSudoCodeSent] = useState(false)
  const [sudoBusy, setSudoBusy] = useState(false)

  const loadAccount = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const [nextSecurity, nextSessions, nextConsents] = await Promise.all([
        getAccountSecurity(),
        getAccountSessions(),
        getAccountConsents().catch(() => ({})),
      ])
      setSecurity(nextSecurity)
      setSessions(nextSessions)
      setConsents({
        marketings: nextConsents.marketings ?? false,
        analytics: nextConsents.analytics ?? false,
        personnalization: nextConsents.personnalization ?? false,
      })
    } catch (error) {
      setLoadError(getApiErrorMessage(error, "Impossible de charger les paramètres de sécurité."))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadAccount()
  }, [loadAccount])

  const runProtected = async (action: () => Promise<void>) => {
    setActionError(null)
    try {
      await action()
      setSudoAction(null)
    } catch (error) {
      if (isSudoRequired(error)) {
        setSudoAction(() => action)
        setSudoCode("")
        setSudoCodeSent(false)
        setActionError("Confirmez votre identité avec un code à usage unique pour continuer.")
        return
      }
      setActionError(getApiErrorMessage(error, "L’opération a échoué."))
    }
  }

  const sendSudoCode = async () => {
    setSudoBusy(true)
    setActionError(null)
    try {
      await sendAccountSudoCode(sudoChannel)
      setSudoCodeSent(true)
      showToast("Code de vérification envoyé.")
    } catch (error) {
      setActionError(getApiErrorMessage(error, "Impossible d’envoyer le code de vérification."))
    } finally {
      setSudoBusy(false)
    }
  }

  const verifySudoAndRun = async () => {
    if (!sudoAction || sudoCode.trim().length < 4) return
    setSudoBusy(true)
    setActionError(null)
    try {
      await verifyAccountSudoCode(sudoChannel, sudoCode.trim())
      const action = sudoAction
      setSudoAction(null)
      setSudoCode("")
      setSudoCodeSent(false)
      await action()
    } catch (error) {
      setActionError(getApiErrorMessage(error, "Code invalide ou expiré."))
    } finally {
      setSudoBusy(false)
    }
  }

  const handleUpdatePassword = async (event: React.FormEvent) => {
    event.preventDefault()
    setActionError(null)
    if (passwordForm.next.length < 8) {
      setActionError("Le nouveau mot de passe doit contenir au moins 8 caractères.")
      return
    }
    if (passwordForm.next !== passwordForm.confirm) {
      setActionError("La confirmation ne correspond pas au nouveau mot de passe.")
      return
    }
    setPasswordBusy(true)
    try {
      await runProtected(async () => {
        await changeAccountPassword(passwordForm.next)
        setPasswordForm({ next: "", confirm: "" })
        showToast("Mot de passe mis à jour.")
        setSecurity((current) =>
          current ? { ...current, passwordLastChangedAt: new Date().toISOString() } : current,
        )
      })
    } finally {
      setPasswordBusy(false)
    }
  }

  const handleSetupTwoFactor = async () => {
    setTwoFactorBusy(true)
    try {
      await runProtected(async () => {
        const setup = await setupAccountTwoFactor()
        setTwoFactorSetup(setup)
        setTwoFactorCode("")
      })
    } finally {
      setTwoFactorBusy(false)
    }
  }

  const handleVerifyTwoFactor = async (event: React.FormEvent) => {
    event.preventDefault()
    if (twoFactorCode.trim().length < 4) return
    setTwoFactorBusy(true)
    try {
      await runProtected(async () => {
        await verifyAccountTwoFactor(twoFactorCode.trim())
        setSecurity((current) => (current ? { ...current, twoFactorEnabled: true } : current))
        setTwoFactorSetup(null)
        setTwoFactorCode("")
        showToast("Double authentification activée.")
        try {
          const codes = await regenerateAccountRecoveryCodes()
          setRecoveryCodes(codes)
        } catch {
          // Recovery codes can be regenerated later from the security card.
        }
      })
    } finally {
      setTwoFactorBusy(false)
    }
  }

  const handleDisableTwoFactor = async () => {
    setTwoFactorBusy(true)
    try {
      await runProtected(async () => {
        await disableAccountTwoFactor()
        setSecurity((current) => (current ? { ...current, twoFactorEnabled: false } : current))
        setRecoveryCodes([])
        showToast("Double authentification désactivée.")
      })
    } finally {
      setTwoFactorBusy(false)
    }
  }

  const handleRegenerateCodes = async () => {
    setTwoFactorBusy(true)
    try {
      await runProtected(async () => {
        const codes = await regenerateAccountRecoveryCodes()
        setRecoveryCodes(codes)
        showToast("Nouveaux codes de secours générés.")
      })
    } finally {
      setTwoFactorBusy(false)
    }
  }

  const handleRevokeSession = async (sessionId: string) => {
    setSessionBusyId(sessionId)
    setActionError(null)
    try {
      await revokeAccountSession(sessionId)
      setSessions((current) => current.filter((session) => session.id !== sessionId))
      showToast("Session révoquée.")
    } catch (error) {
      setActionError(getApiErrorMessage(error, "Impossible de révoquer cette session."))
    } finally {
      setSessionBusyId(null)
    }
  }

  const handleRevokeOtherSessions = async () => {
    setRevokeAllBusy(true)
    setActionError(null)
    try {
      await revokeOtherAccountSessions()
      setSessions((current) => current.filter((session) => session.current))
      showToast("Les autres sessions ont été fermées.")
    } catch (error) {
      setActionError(getApiErrorMessage(error, "Impossible de fermer les autres sessions."))
    } finally {
      setRevokeAllBusy(false)
    }
  }

  const handleRequestExport = async () => {
    setExportBusy(true)
    setActionError(null)
    setExportInfo(null)
    try {
      await requestAccountDataExport()
      setExportInfo("Votre export est en préparation. Vous pourrez télécharger l’archive dès qu’il sera prêt.")
      showToast("Demande d’export enregistrée.")
    } catch (error) {
      setActionError(getApiErrorMessage(error, "Impossible de demander l’export de vos données."))
    } finally {
      setExportBusy(false)
    }
  }

  const handleDownloadExport = async () => {
    setExportBusy(true)
    setActionError(null)
    try {
      const result = await checkAccountDataExport()
      if (result.status === "ready") {
        const url = URL.createObjectURL(result.blob)
        const link = document.createElement("a")
        link.href = url
        link.download = result.filename
        document.body.appendChild(link)
        link.click()
        link.remove()
        URL.revokeObjectURL(url)
        setExportInfo("Archive téléchargée.")
      } else if (result.status === "pending") {
        setExportInfo(
          `Export en cours (${result.state ?? "en préparation"}). Réessayez dans quelques minutes.`,
        )
      } else if (result.status === "expired") {
        setExportInfo("Votre dernier export a expiré. Demandez-en un nouveau.")
      } else {
        setExportInfo("Aucun export disponible pour le moment. Demandez d’abord un export.")
      }
    } catch (error) {
      setActionError(getApiErrorMessage(error, "Impossible de récupérer l’export."))
    } finally {
      setExportBusy(false)
    }
  }

  const handleSaveConsents = async () => {
    setConsentsSaving(true)
    setActionError(null)
    try {
      const updated = await updateAccountConsents(consents)
      setConsents({
        marketings: updated.marketings ?? consents.marketings,
        analytics: updated.analytics ?? consents.analytics,
        personnalization: updated.personnalization ?? consents.personnalization,
      })
      showToast("Consentements enregistrés.")
    } catch (error) {
      setActionError(getApiErrorMessage(error, "Impossible d’enregistrer vos consentements."))
    } finally {
      setConsentsSaving(false)
    }
  }

  const otherSessionsCount = sessions.filter((session) => !session.current).length

  return (
    <div className="space-y-6">
      {loadError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-xs font-semibold text-rose-600 dark:text-rose-400"
        >
          <span>{loadError}</span>
          <Button variant="outline" size="sm" onClick={() => void loadAccount()}>
            <RefreshCw size={13} />
            Réessayer
          </Button>
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-amber-500/25 bg-amber-500/10 p-4 text-xs font-semibold text-amber-700 dark:text-amber-300"
        >
          <AlertTriangle size={15} className="mt-0.5 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {sudoAction && (
        <Card className="border-primary/30">
          <CardHeader className="bg-primary/5">
            <div className="flex items-center gap-2">
              <ShieldCheck size={18} className="text-primary" />
              <div>
                <CardTitle>Vérification de sécurité requise</CardTitle>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Cette action sensible demande un code à usage unique.
                </p>
              </div>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setSudoAction(null)}>
              Annuler
            </Button>
          </CardHeader>
          <CardBody className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => { setSudoChannel("email"); setSudoCodeSent(false) }}
                className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                  sudoChannel === "email"
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border text-muted-foreground hover:bg-muted"
                }`}
              >
                <Mail size={14} />
                Par e-mail
              </button>
              <button
                type="button"
                onClick={() => { setSudoChannel("phone"); setSudoCodeSent(false) }}
                className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                  sudoChannel === "phone"
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border text-muted-foreground hover:bg-muted"
                }`}
              >
                <Phone size={14} />
                Par SMS
              </button>
            </div>
            {sudoCodeSent ? (
              <div className="space-y-3">
                <label className="block text-xs font-semibold text-foreground" htmlFor="sudo-code">
                  Code de vérification
                </label>
                <input
                  id="sudo-code"
                  value={sudoCode}
                  onChange={(event) => setSudoCode(event.target.value)}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={10}
                  placeholder="123456"
                  className="w-full max-w-xs rounded-xl border border-border bg-card px-3.5 py-2 text-sm text-foreground focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="primary"
                    size="sm"
                    loading={sudoBusy}
                    disabled={sudoCode.trim().length < 4}
                    onClick={() => void verifySudoAndRun()}
                  >
                    Vérifier et continuer
                  </Button>
                  <Button variant="outline" size="sm" loading={sudoBusy} onClick={() => void sendSudoCode()}>
                    Renvoyer le code
                  </Button>
                </div>
              </div>
            ) : (
              <Button variant="primary" size="sm" loading={sudoBusy} onClick={() => void sendSudoCode()}>
                Envoyer le code par {sudoChannel === "email" ? "e-mail" : "SMS"}
              </Button>
            )}
          </CardBody>
        </Card>
      )}

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Lock size={18} className="text-primary" />
            <div>
              <CardTitle>Sécurité du compte</CardTitle>
              <p className="mt-0.5 text-xs text-muted-foreground">
                État de vos protections et dernières activités de connexion
              </p>
            </div>
          </div>
        </CardHeader>
        <CardBody>
          {loading ? (
            <div role="status" className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 size={14} className="animate-spin" />
              Chargement des paramètres de sécurité…
            </div>
          ) : security ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[
                { label: "Adresse e-mail vérifiée", enabled: security.emailVerified },
                { label: "Téléphone vérifié", enabled: security.phoneVerified },
                { label: "Double authentification", enabled: security.twoFactorEnabled },
              ].map(({ label, enabled }) => (
                <div
                  key={label}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-card p-3.5 text-xs"
                >
                  <span className="font-medium text-muted-foreground">{label}</span>
                  <Badge variant={enabled ? "success" : "warning"} dot>
                    {enabled ? "Activé" : "Inactif"}
                  </Badge>
                </div>
              ))}
              <div className="rounded-xl border border-border/70 bg-card p-3.5 text-xs">
                <span className="block text-[11px] text-muted-foreground">Dernière connexion</span>
                <strong className="mt-1 block text-foreground">{formatDate(security.lastLoginAt)}</strong>
              </div>
              <div className="rounded-xl border border-border/70 bg-card p-3.5 text-xs">
                <span className="block text-[11px] text-muted-foreground">Mot de passe modifié</span>
                <strong className="mt-1 block text-foreground">
                  {security.passwordLastChangedAt ? formatDate(security.passwordLastChangedAt) : "Non renseigné"}
                </strong>
              </div>
            </div>
          ) : null}
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <KeyRound size={18} className="text-primary" />
            <div>
              <CardTitle>Mot de passe</CardTitle>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Utilisez au moins 8 caractères, différents de vos autres comptes
              </p>
            </div>
          </div>
        </CardHeader>
        <CardBody>
          <form onSubmit={(event) => void handleUpdatePassword(event)} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-foreground" htmlFor="new-password">
                  Nouveau mot de passe *
                </label>
                <div className="relative">
                  <input
                    id="new-password"
                    required
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    minLength={8}
                    value={passwordForm.next}
                    onChange={(event) => setPasswordForm({ ...passwordForm, next: event.target.value })}
                    placeholder="Minimum 8 caractères"
                    className="w-full rounded-xl border border-border bg-card py-2 pr-10 pl-3.5 text-sm text-foreground focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? "Masquer les mots de passe" : "Afficher les mots de passe"}
                    aria-pressed={showPassword}
                    className="absolute top-1/2 right-2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground hover:bg-muted"
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-foreground" htmlFor="confirm-password">
                  Confirmer le nouveau mot de passe *
                </label>
                <input
                  id="confirm-password"
                  required
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={passwordForm.confirm}
                  onChange={(event) => setPasswordForm({ ...passwordForm, confirm: event.target.value })}
                  placeholder="••••••••••••"
                  className="w-full rounded-xl border border-border bg-card px-3.5 py-2 text-sm text-foreground focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="submit" variant="primary" size="sm" loading={passwordBusy}>
                Mettre à jour le mot de passe
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Smartphone size={18} className="text-primary" />
            <div>
              <CardTitle>Double authentification (TOTP)</CardTitle>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Protégez votre connexion avec une application d’authentification
              </p>
            </div>
          </div>
          {security && (
            <Badge variant={security.twoFactorEnabled ? "success" : "warning"}>
              {security.twoFactorEnabled ? "Activée" : "Inactive"}
            </Badge>
          )}
        </CardHeader>
        <CardBody className="space-y-4">
          {loading ? (
            <p className="text-xs text-muted-foreground">Chargement…</p>
          ) : security?.twoFactorEnabled ? (
            <div className="flex flex-wrap gap-2.5">
              <Button variant="outline" size="sm" loading={twoFactorBusy} onClick={() => void handleRegenerateCodes()}>
                Générer de nouveaux codes de secours
              </Button>
              <Button variant="danger" size="sm" loading={twoFactorBusy} onClick={() => void handleDisableTwoFactor()}>
                Désactiver la double authentification
              </Button>
            </div>
          ) : twoFactorSetup ? (
            <form onSubmit={(event) => void handleVerifyTwoFactor(event)} className="space-y-4">
              <p className="text-xs leading-relaxed text-muted-foreground">
                Scannez ce code avec votre application d’authentification, ou saisissez la clé manuellement.
              </p>
              {twoFactorSetup.qrCodeUrl && (
                <img
                  src={twoFactorSetup.qrCodeUrl}
                  alt="Code QR de configuration de la double authentification"
                  className="size-44 rounded-xl border border-border bg-white p-2"
                />
              )}
              <code className="block max-w-md break-all rounded-lg bg-muted p-3 text-xs text-foreground">
                {twoFactorSetup.secret}
              </code>
              <div className="max-w-xs">
                <label className="mb-1 block text-xs font-semibold text-foreground" htmlFor="totp-code">
                  Code de votre application
                </label>
                <input
                  id="totp-code"
                  value={twoFactorCode}
                  onChange={(event) => setTwoFactorCode(event.target.value)}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={10}
                  required
                  placeholder="123456"
                  className="w-full rounded-xl border border-border bg-card px-3.5 py-2 text-sm text-foreground focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="submit" variant="primary" size="sm" loading={twoFactorBusy}>
                  Activer la protection
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => setTwoFactorSetup(null)}>
                  Annuler
                </Button>
              </div>
            </form>
          ) : (
            <Button variant="primary" size="sm" loading={twoFactorBusy} onClick={() => void handleSetupTwoFactor()}>
              Configurer la double authentification
            </Button>
          )}

          {recoveryCodes.length > 0 && (
            <div className="rounded-xl border border-border bg-muted/30 p-4">
              <p className="flex items-center gap-2 text-xs font-bold text-foreground">
                <CheckCircle2 size={14} className="text-emerald-500" />
                Codes de secours
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Conservez ces codes dans un endroit sûr. Chaque code ne peut être utilisé qu’une seule fois.
              </p>
              <ul className="mt-3 grid grid-cols-2 gap-2 font-mono text-xs text-foreground sm:grid-cols-3">
                {recoveryCodes.map((code) => (
                  <li key={code} className="rounded-lg border border-border bg-card px-2.5 py-1.5">
                    {code}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Laptop size={18} className="text-primary" />
            <div>
              <CardTitle>Sessions actives</CardTitle>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Appareils actuellement connectés à votre compte
              </p>
            </div>
          </div>
          {otherSessionsCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              loading={revokeAllBusy}
              onClick={() => void handleRevokeOtherSessions()}
            >
              Fermer les autres sessions
            </Button>
          )}
        </CardHeader>
        <CardBody>
          {loading ? (
            <p className="text-xs text-muted-foreground">Chargement des sessions…</p>
          ) : sessions.length === 0 ? (
            <p className="text-xs text-muted-foreground">Aucune session active détectée.</p>
          ) : (
            <div className="divide-y divide-border/60 overflow-hidden rounded-xl border border-border bg-card">
              {sessions.map((session) => (
                <div
                  key={session.id}
                  className="flex flex-col gap-3 p-3.5 text-xs sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="mt-0.5 text-primary">
                      {/mobile|iphone|android/i.test(`${session.device} ${session.operatingSystem}`) ? (
                        <Smartphone size={16} />
                      ) : (
                        <Laptop size={16} />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 font-semibold text-foreground">
                        {session.device} · {session.browser}
                        {session.current && <Badge variant="success">Session actuelle</Badge>}
                      </p>
                      <p className="mt-0.5 break-words text-[11px] text-muted-foreground">
                        {[session.operatingSystem, session.location, session.ipAddress].filter(Boolean).join(" · ")}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        Dernière activité : {formatDate(session.lastActiveAt)}
                      </p>
                    </div>
                  </div>
                  {!session.current && (
                    <Button
                      variant="outline"
                      size="sm"
                      loading={sessionBusyId === session.id}
                      onClick={() => void handleRevokeSession(session.id)}
                    >
                      Déconnecter
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <FileText size={18} className="text-primary" />
            <div>
              <CardTitle>Confidentialité & données personnelles</CardTitle>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Exportez vos données ou gérez votre consentement d’analyse
              </p>
            </div>
          </div>
        </CardHeader>
        <CardBody className="space-y-4">
          <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-foreground">Exporter une copie de vos données</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Générez une archive sécurisée de vos informations et transactions, puis téléchargez-la.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" loading={exportBusy} onClick={() => void handleRequestExport()}>
                Demander un export
              </Button>
              <Button variant="outline" size="sm" disabled={exportBusy} onClick={() => void handleDownloadExport()}>
                <Download size={13} />
                Télécharger l’archive
              </Button>
            </div>
          </div>
          {exportInfo && (
            <p role="status" className="rounded-xl border border-primary/20 bg-primary/5 p-3 text-xs text-foreground">
              {exportInfo}
            </p>
          )}

          <div className="flex flex-col gap-3 rounded-xl border border-border bg-muted/20 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold text-foreground">
                Consentement d’analyse et de télémétrie
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Autorisez l’analyse anonyme de l’utilisation du portail pour l’améliorer.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <button
                type="button"
                role="switch"
                aria-checked={consents.analytics}
                aria-label="Consentement d’analyse"
                onClick={() => setConsents({ ...consents, analytics: !consents.analytics })}
                className={`relative h-6 w-11 rounded-full transition-colors ${
                  consents.analytics ? "bg-primary" : "bg-muted-foreground/30"
                }`}
              >
                <span
                  className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
                    consents.analytics ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
              <Button
                variant="outline"
                size="sm"
                loading={consentsSaving}
                onClick={() => void handleSaveConsents()}
              >
                Enregistrer
              </Button>
            </div>
          </div>
        </CardBody>
      </Card>
    </div>
  )
}
