import { useCallback, useEffect, useState } from "react"
import axios from "axios"
import { Navigate, Outlet, useLocation } from "react-router"
import { Loader2, ShieldAlert } from "lucide-react"
import { getCurrentUser } from "@/service/auth"
import { Button } from "@/components/ui"

const ProtectedRoute = () => {
  const location = useLocation()
  const [status, setStatus] = useState<"checking" | "authenticated" | "unauthenticated" | "error">("checking")
  const [retryKey, setRetryKey] = useState(0)

  const checkSession = useCallback(() => {
    let active = true

    setStatus("checking")
    getCurrentUser().then((user) => {
      if (active) {
        setStatus(user.role === "seller" && user.status === "active" ? "authenticated" : "unauthenticated")
      }
    }).catch((error: unknown) => {
      if (!active) return
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        setStatus("unauthenticated")
        return
      }
      console.error("Failed to validate seller session:", error)
      setStatus("error")
    })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => checkSession(), [checkSession, retryKey])

  useEffect(() => {
    const onExpired = () => setRetryKey((key) => key + 1)
    window.addEventListener("nova:auth-expired", onExpired)
    return () => window.removeEventListener("nova:auth-expired", onExpired)
  }, [])

  if (status === "checking") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background text-muted-foreground"
      >
        <div className="flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Loader2 size={22} className="animate-spin" aria-hidden="true" />
        </div>
        <p className="text-sm font-medium">Vérification de la session…</p>
      </div>
    )
  }

  if (status === "error") {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background p-6 text-center">
        <div className="flex size-11 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-600">
          <ShieldAlert size={22} aria-hidden="true" />
        </div>
        <p role="alert" className="text-sm font-semibold text-rose-600">
          Impossible de vérifier votre session.
        </p>
        <p className="max-w-sm text-xs text-muted-foreground">
          Vérifiez votre connexion puis réessayez.
        </p>
        <Button variant="outline" size="sm" onClick={() => setRetryKey((key) => key + 1)}>
          Réessayer
        </Button>
      </main>
    )
  }

  if (status === "unauthenticated") {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return <Outlet />
}

export default ProtectedRoute
