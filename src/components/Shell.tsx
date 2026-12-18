import { useEffect, useMemo, useRef, useState } from "react"
import { Outlet, useLocation, useNavigate } from "react-router"
import {
  LayoutDashboard,
  ShoppingBag,
  Truck,
  Package,
  Warehouse,
  Users,
  Star,
  Store as StoreIcon,
  BarChart3,
  Settings,
  Bell,
  Search,
  Menu,
  X,
  LogOut,
  ChevronDown,
  AlertTriangle,
  Check,
  Globe,
  Bot,
  Loader2,
  CornerDownLeft,
} from "lucide-react"
import { useTranslation } from "react-i18next"
import { useStore } from "@/context/useStore"
import { TutorialProvider } from "@/features/tutorials/context/TutorialContext"
import largeLogo from "@/assets/LargeNova.png"
import { tutorialService } from "@/features/tutorials/services/tutorialService"
import {
  getSellerNotifications,
  getSellerProfile,
  markAllSellerNotificationsRead,
  markSellerNotificationRead,
} from "@/service/account"
import type { User } from "@/type/auth"
import type { SellerNotification } from "@/type/notification"
import { requestLogout } from "@/service/auth"
import { subscribeToSellerNotifications } from "@/service/realtime"
import { clearCsrfToken } from "@/service/axios"

const navItems = [
  { path: "/dashboard", labelKey: "nav.dashboard", icon: LayoutDashboard },
  { path: "/orders", labelKey: "nav.orders", icon: ShoppingBag },
  { path: "/deliveries", labelKey: "nav.deliveries", icon: Truck },
  { path: "/products", labelKey: "nav.products", icon: Package },
  { path: "/inventory", labelKey: "nav.inventory", icon: Warehouse },
  { path: "/customers", labelKey: "nav.customers", icon: Users },
  { path: "/reviews", labelKey: "nav.reviews", icon: Star },
  { path: "/store", labelKey: "nav.store", icon: StoreIcon },
  { path: "/analytics", labelKey: "nav.analytics", icon: BarChart3 },
  { path: "/ai-automation", labelKey: "nav.aiAutomation", icon: Bot },
  { path: "/settings", labelKey: "nav.settings", icon: Settings },
]

const notificationIcon = (type: SellerNotification["type"]) => {
  if (type === "order") return ShoppingBag
  if (type === "review") return Star
  if (type === "security") return AlertTriangle
  return Bell
}

const formatNotificationTime = (date: string) =>
  new Intl.DateTimeFormat(undefined, {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(date))

const Shell = () => {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { t, i18n } = useTranslation()

  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [storeOpen, setStoreOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [notifications, setNotifications] = useState<SellerNotification[]>([])
  const [notificationsLoading, setNotificationsLoading] = useState(true)
  const [notificationsMoreLoading, setNotificationsMoreLoading] = useState(false)
  const [notificationsMoreError, setNotificationsMoreError] = useState<string | null>(null)
  const [notificationPage, setNotificationPage] = useState(1)
  const [notificationTotalPages, setNotificationTotalPages] = useState(1)
  const [notificationsError, setNotificationsError] = useState<string | null>(null)
  const [notificationsRealtimeConnected, setNotificationsRealtimeConnected] = useState(false)
  const [profile, setProfile] = useState<User | null>(null)
  const [logoutError, setLogoutError] = useState<string | null>(null)
  const [logoutPending, setLogoutPending] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [searchOpen, setSearchOpen] = useState(false)
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)

  const notifRef = useRef<HTMLDivElement>(null)
  const userMenuRef = useRef<HTMLDivElement>(null)
  const storeRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const mobileSearchInputRef = useRef<HTMLInputElement>(null)

  const {
    stores,
    selectedStore,
    loading: storesLoading,
    selectStore,
  } = useStore()

  useEffect(() => {
    let active = true

    Promise.allSettled([getSellerProfile(), getSellerNotifications()]).then(([profileResult, notificationResult]) => {
      if (!active) return

      if (profileResult.status === "fulfilled") {
        setProfile(profileResult.value)
      } else {
        console.error("Failed to load seller profile:", profileResult.reason)
      }

      if (notificationResult.status === "fulfilled") {
        setNotificationPage(notificationResult.value.meta.page)
        setNotificationTotalPages(notificationResult.value.meta.totalPages)
        setNotifications((current) => {
          const realtimeIds = new Set(current.map((notification) => notification.id))
          return [
            ...current,
            ...notificationResult.value.data.filter((notification) => !realtimeIds.has(notification.id)),
          ].sort((left, right) => right.createdAt.localeCompare(left.createdAt))
        })
      } else {
        console.error("Failed to load seller notifications:", notificationResult.reason)
        setNotificationsError("Impossible de charger les notifications.")
      }
      setNotificationsLoading(false)
    })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    return subscribeToSellerNotifications((notification) => {
      setNotifications((current) => [
        notification,
        ...current.filter((item) => item.id !== notification.id),
      ].slice(0, 50))
    }, (state) => setNotificationsRealtimeConnected(state === "connected"))
  }, [])

  // Close popovers on outside click.
  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node
      if (notifRef.current && !notifRef.current.contains(target)) setNotifOpen(false)
      if (userMenuRef.current && !userMenuRef.current.contains(target)) setUserMenuOpen(false)
      if (storeRef.current && !storeRef.current.contains(target)) setStoreOpen(false)
      if (searchRef.current && !searchRef.current.contains(target)) setSearchOpen(false)
    }
    document.addEventListener("mousedown", onPointerDown)
    return () => document.removeEventListener("mousedown", onPointerDown)
  }, [])

  // Close transient panels on route change and Escape.
  useEffect(() => {
    setSidebarOpen(false)
    setNotifOpen(false)
    setUserMenuOpen(false)
    setStoreOpen(false)
    setSearchOpen(false)
    setMobileSearchOpen(false)
  }, [pathname])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSidebarOpen(false)
        setNotifOpen(false)
        setUserMenuOpen(false)
        setStoreOpen(false)
        setSearchOpen(false)
        setMobileSearchOpen(false)
        return
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        searchInputRef.current?.focus()
        setSearchOpen(true)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  useEffect(() => {
    if (!sidebarOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [sidebarOpen])

  useEffect(() => {
    if (mobileSearchOpen) mobileSearchInputRef.current?.focus()
  }, [mobileSearchOpen])

  const searchResults = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    if (!query) return navItems
    return navItems.filter((item) =>
      `${t(item.labelKey)} ${item.path}`.toLowerCase().includes(query),
    )
  }, [searchQuery, t])

  const openSearchResult = (path: string) => {
    navigate(path)
    setSearchQuery("")
    setSearchOpen(false)
    setMobileSearchOpen(false)
  }

  const markAllNotificationsRead = async () => {
    try {
      await markAllSellerNotificationsRead()
      setNotifications((current) => current.map((notification) => ({ ...notification, read: true })))
    } catch (error) {
      console.error("Failed to mark notifications as read:", error)
      setNotificationsError("Impossible de mettre à jour les notifications.")
    }
  }

  const markNotificationRead = async (notification: SellerNotification) => {
    if (notification.read) return
    try {
      await markSellerNotificationRead(notification.id)
      setNotifications((current) =>
        current.map((item) => item.id === notification.id ? { ...item, read: true } : item),
      )
    } catch (error) {
      console.error("Failed to mark notification as read:", error)
      setNotificationsError("Impossible de mettre à jour cette notification.")
    }
  }

  const loadMoreNotifications = async () => {
    if (notificationsMoreLoading || notificationPage >= notificationTotalPages) return
    setNotificationsMoreLoading(true)
    setNotificationsMoreError(null)
    try {
      const response = await getSellerNotifications(notificationPage + 1, 10)
      setNotifications((current) => {
        const currentIds = new Set(current.map((notification) => notification.id))
        return [
          ...current,
          ...response.data.filter((notification) => !currentIds.has(notification.id)),
        ].sort((left, right) => right.createdAt.localeCompare(left.createdAt))
      })
      setNotificationPage(response.meta.page)
      setNotificationTotalPages(response.meta.totalPages)
    } catch (error: unknown) {
      console.error("Failed to load older seller notifications:", error)
      setNotificationsMoreError("Impossible de charger les anciennes notifications.")
    } finally {
      setNotificationsMoreLoading(false)
    }
  }

  const sellerName = profile?.name ?? [profile?.firstName, profile?.lastName].filter(Boolean).join(" ")
  const initials = sellerName ? sellerName.slice(0, 2).toUpperCase() : "…"
  const unreadNotifications = notifications.filter((notification) => !notification.read).length

  const go = (path: string) => {
    navigate(path)
    setSidebarOpen(false)
  }

  const logout = async () => {
    if (logoutPending) return
    setLogoutError(null)
    setLogoutPending(true)
    try {
      await requestLogout()
      tutorialService.resetSessionOnLogout()
      localStorage.removeItem("currentStore")
      localStorage.removeItem("selectedStoreId")
      navigate("/login")
    } catch (error) {
      console.error("Failed to log out seller:", error)
      setLogoutError("Impossible de vous déconnecter. Réessayez.")
    } finally {
      clearCsrfToken()
      setLogoutPending(false)
    }
  }

  const handleStoreChange = (storeId: string) => {
    selectStore(storeId)
    setStoreOpen(false)
  }

  const toggleLanguage = () => {
    const nextLang = i18n.language === "fr" ? "en" : "fr"
    i18n.changeLanguage(nextLang)
  }

  const renderSearchResults = (onPick: (path: string) => void) => (
    <div
      role="listbox"
      aria-label="Résultats de recherche"
      className="overflow-hidden rounded-xl border border-border bg-card p-1.5 shadow-xl"
    >
      {searchResults.length === 0 ? (
        <p className="px-3 py-3 text-xs text-muted-foreground">Aucune page correspondante.</p>
      ) : (
        searchResults.map((item) => {
          const Icon = item.icon
          return (
            <button
              key={item.path}
              type="button"
              role="option"
              aria-selected={pathname === item.path}
              onClick={() => onPick(item.path)}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-foreground transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
            >
              <Icon size={15} className="text-muted-foreground" />
              <span className="flex-1">{t(item.labelKey)}</span>
              <CornerDownLeft size={12} className="text-muted-foreground" />
            </button>
          )
        })
      )}
    </div>
  )

  return (
    <TutorialProvider>
      <div className="flex h-full overflow-hidden bg-background text-foreground">
        <a
          href="#seller-main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-xl focus:bg-primary focus:px-4 focus:py-3 focus:text-xs focus:font-semibold focus:text-white"
        >
          Aller au contenu principal
        </a>

        {sidebarOpen && (
          <div
            className="fixed inset-0 z-40 bg-foreground/30 backdrop-blur-xs transition-opacity lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
        )}

        <aside
          aria-label="Navigation principale"
          className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-border/80 bg-card transition-transform duration-200 lg:static lg:translate-x-0 ${
            sidebarOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"
          }`}
        >
          <div className="flex items-center gap-3 border-b border-border/60 px-5 py-4">
            <img
              src={largeLogo}
              alt="Nova Market"
              className="h-8 w-auto max-w-[130px] shrink-0 object-contain"
            />

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-xs font-medium text-muted-foreground">
                  Espace Marchand
                </span>
                {selectedStore?.verified && (
                  <span className="shrink-0 rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                    Vérifiée
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              aria-label="Fermer le menu"
              className="rounded-lg p-2 text-muted-foreground hover:bg-muted lg:hidden"
              onClick={() => setSidebarOpen(false)}
            >
              <X size={18} />
            </button>
          </div>

          <div className="relative mx-3.5 mt-3.5" ref={storeRef}>
            <button
              type="button"
              data-tour="store-switcher"
              disabled={storesLoading || !selectedStore}
              onClick={() => setStoreOpen((open) => !open)}
              aria-expanded={storeOpen}
              aria-haspopup="listbox"
              className="flex w-full cursor-pointer items-center gap-3 rounded-xl border border-border/60 bg-muted/60 p-2.5 text-left transition-all hover:bg-muted disabled:opacity-60"
            >
              {selectedStore?.logoUrl ? (
                <img
                  src={selectedStore.logoUrl}
                  alt={selectedStore.name}
                  className="h-9 w-9 shrink-0 rounded-lg border border-border bg-background object-cover"
                />
              ) : (
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                  <StoreIcon size={16} />
                </div>
              )}

              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-xs font-semibold text-foreground">
                  {storesLoading
                    ? t("common.loading")
                    : selectedStore?.name ?? "—"}
                </p>

                <div className="mt-0.5 flex items-center gap-1.5">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      selectedStore?.isOpen ? "animate-pulse bg-emerald-500" : "bg-muted-foreground"
                    }`}
                  />
                  <span className="text-[11px] text-muted-foreground">
                    {selectedStore?.isOpen ? t("common.open") : t("common.closed")}
                  </span>
                </div>
              </div>

              <ChevronDown
                size={14}
                className={`shrink-0 text-muted-foreground transition-transform duration-200 ${
                  storeOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {storeOpen && stores.length > 0 && (
              <div className="absolute top-full right-0 left-0 z-50 mt-1.5 overflow-hidden rounded-xl border border-border/90 bg-card shadow-xl animate-slide-down">
                <div className="flex items-center justify-between border-b border-border/60 bg-muted/40 px-3.5 py-2">
                  <p className="text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                    Mes Boutiques ({stores.length})
                  </p>
                  <button
                    type="button"
                    onClick={() => { setStoreOpen(false); navigate("/store"); }}
                    className="text-[11px] font-medium text-primary hover:underline"
                  >
                    Gérer
                  </button>
                </div>

                <div role="listbox" className="max-h-60 space-y-1 overflow-y-auto p-1.5">
                  {stores.map((store) => {
                    const isSelected = selectedStore?.id === store.id

                    return (
                      <button
                        key={store.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => handleStoreChange(store.id)}
                        className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left transition-colors ${
                          isSelected
                            ? "bg-primary/10 font-semibold text-primary"
                            : "text-foreground hover:bg-muted"
                        }`}
                      >
                        {store.logoUrl ? (
                          <img
                            src={store.logoUrl}
                            alt={store.name}
                            className="h-7 w-7 shrink-0 rounded-md border border-border object-cover"
                          />
                        ) : (
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-muted">
                            <StoreIcon size={14} />
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs">{store.name}</p>
                          <p className="text-[10px] text-muted-foreground">
                            {store.isOpen ? "Ouverte" : "Fermée"}
                          </p>
                        </div>

                        {isSelected && (
                          <Check size={14} className="shrink-0 text-primary" />
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          </div>

          <nav data-tour="sidebar-navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
            {navItems.map(({ path, labelKey, icon: Icon }) => {
              const isActive = pathname === path
              return (
                <button
                  key={path}
                  type="button"
                  data-tour={`nav-${path.replace("/", "")}`}
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => go(path)}
                  className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-150 ${
                    isActive
                      ? "bg-primary font-semibold text-white shadow-xs"
                      : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                  }`}
                >
                  <Icon
                    size={18}
                    className={isActive ? "text-white" : "text-muted-foreground"}
                  />
                  <span className="flex-1 text-left">{t(labelKey)}</span>
                </button>
              )
            })}
          </nav>

          <div className="border-t border-border/60 bg-muted/20 p-3">
            <div className="mb-2 flex items-center gap-2.5 rounded-lg px-2 py-1.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-tr from-primary to-blue-600 text-[11px] font-bold text-white">
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-foreground">
                  {sellerName || t("common.loading")}
                </p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {profile?.email ?? "—"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void logout()}
              disabled={logoutPending}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-rose-500/10 hover:text-rose-600 disabled:opacity-50"
            >
              {logoutPending ? <Loader2 size={15} className="animate-spin" /> : <LogOut size={15} />}
              {t("logout")}
            </button>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-background">
          <header className="sticky top-0 z-30 flex h-16 flex-none items-center justify-between gap-2 border-b border-border/80 bg-card/80 px-3 backdrop-blur-md sm:gap-3 sm:px-5">
            <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
              <button
                type="button"
                aria-label="Ouvrir le menu"
                aria-expanded={sidebarOpen}
                className="cursor-pointer rounded-lg p-2 text-muted-foreground hover:bg-muted lg:hidden"
                onClick={() => setSidebarOpen(true)}
              >
                <Menu size={20} />
              </button>

              <div className="relative hidden w-full max-w-sm items-center sm:flex" ref={searchRef}>
                <Search
                  size={15}
                  className="pointer-events-none absolute left-3 text-muted-foreground"
                />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(event) => {
                    setSearchQuery(event.target.value)
                    setSearchOpen(true)
                  }}
                  onFocus={() => setSearchOpen(true)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && searchResults[0]) {
                      event.preventDefault()
                      openSearchResult(searchResults[0].path)
                    }
                  }}
                  placeholder="Rechercher une page… (Ctrl+K)"
                  aria-label="Rechercher une page"
                  aria-expanded={searchOpen}
                  aria-controls="seller-search-results"
                  className="w-full rounded-xl border border-border/50 bg-muted/60 py-2 pr-4 pl-9 text-xs text-foreground transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                />
                {searchOpen && (
                  <div id="seller-search-results" className="absolute top-full right-0 left-0 z-50 mt-2">
                    {renderSearchResults(openSearchResult)}
                  </div>
                )}
              </div>

              <button
                type="button"
                aria-label="Rechercher une page"
                aria-expanded={mobileSearchOpen}
                onClick={() => setMobileSearchOpen((open) => !open)}
                className="cursor-pointer rounded-xl p-2 text-muted-foreground hover:bg-muted sm:hidden"
              >
                <Search size={18} />
              </button>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2.5">
              <button
                type="button"
                onClick={toggleLanguage}
                title="Changer de langue"
                aria-label={`Changer de langue (${i18n.language.toUpperCase()})`}
                className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-border/60 bg-muted/50 px-2.5 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <Globe size={14} />
                <span>{i18n.language.toUpperCase()}</span>
              </button>

              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  className="relative cursor-pointer rounded-xl p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  onClick={() => {
                    setNotifOpen((open) => !open)
                    setUserMenuOpen(false)
                    setStoreOpen(false)
                  }}
                  aria-expanded={notifOpen}
                  aria-haspopup="true"
                  aria-label={`${t("common.notifications")} — ${notificationsRealtimeConnected ? t("common.realtimeConnected") : t("common.reconnecting")}`}
                  title={notificationsRealtimeConnected ? t("common.realtimeConnected") : t("common.reconnecting")}
                >
                  <Bell size={18} />
                  <span
                    aria-hidden="true"
                    className={`absolute right-1 bottom-1 h-1.5 w-1.5 rounded-full ring-2 ring-card ${notificationsRealtimeConnected ? "bg-emerald-500" : "bg-amber-500"}`}
                  />
                  {unreadNotifications > 0 && (
                    <span className="absolute top-0.5 right-0.5 grid min-w-[15px] place-items-center rounded-full bg-primary px-1 text-[9px] font-bold text-white ring-2 ring-card">
                      {unreadNotifications > 9 ? "9+" : unreadNotifications}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute top-full right-0 z-50 mt-2 w-[min(320px,calc(100vw-24px))] overflow-hidden rounded-2xl border border-border bg-card shadow-2xl animate-slide-down">
                    <div className="flex items-center justify-between border-b border-border/60 px-4 py-3">
                      <p className="font-display text-sm font-semibold text-foreground">
                        {t("common.notifications")}
                      </p>
                      <button
                        type="button"
                        className="cursor-pointer text-xs font-medium text-primary hover:underline disabled:opacity-50"
                        onClick={() => void markAllNotificationsRead()}
                        disabled={unreadNotifications === 0}
                      >
                        {t("common.markAllRead")}
                      </button>
                    </div>

                    <div className="max-h-80 divide-y divide-border/60 overflow-y-auto">
                      {notificationsError ? (
                        <p role="alert" className="p-4 text-xs text-rose-600">{notificationsError}</p>
                      ) : notificationsLoading ? (
                        <p className="p-4 text-xs text-muted-foreground">{t("common.loading")}</p>
                      ) : notifications.length === 0 ? (
                        <p className="p-4 text-xs text-muted-foreground">Aucune notification.</p>
                      ) : notifications.map((notification) => {
                        const Icon = notificationIcon(notification.type)
                        return (
                          <button
                            key={notification.id}
                            type="button"
                            onClick={() => void markNotificationRead(notification)}
                            className={`flex w-full items-start gap-3 p-3.5 text-left transition-colors hover:bg-muted/50 ${notification.read ? "" : "bg-primary/5"}`}
                          >
                            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                              <Icon size={14} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-xs leading-snug font-medium text-foreground">{notification.title}</p>
                              <p className="mt-0.5 text-xs text-muted-foreground">{notification.message}</p>
                              <p className="mt-0.5 text-[10px] text-muted-foreground">{formatNotificationTime(notification.createdAt)}</p>
                            </div>
                          </button>
                        )
                      })}
                      {notificationsMoreError && (
                        <p role="alert" className="p-3 text-xs text-rose-600">{notificationsMoreError}</p>
                      )}
                      {!notificationsLoading && !notificationsError && notificationPage < notificationTotalPages && (
                        <button
                          type="button"
                          className="w-full cursor-pointer p-3 text-xs font-medium text-primary hover:bg-muted/50 disabled:opacity-50"
                          disabled={notificationsMoreLoading}
                          onClick={() => void loadMoreNotifications()}
                        >
                          {notificationsMoreLoading ? "Chargement…" : "Charger les anciennes notifications"}
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="relative" ref={userMenuRef}>
                <button
                  type="button"
                  onClick={() => {
                    setUserMenuOpen((open) => !open)
                    setNotifOpen(false)
                    setStoreOpen(false)
                  }}
                  aria-expanded={userMenuOpen}
                  aria-haspopup="true"
                  aria-label="Menu du compte"
                  className="flex cursor-pointer items-center gap-2 rounded-xl border border-border/60 bg-muted/40 py-1 pr-1.5 pl-2 transition-colors hover:bg-muted"
                >
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-tr from-primary to-blue-600 text-xs font-bold text-white shadow-xs">
                    {initials}
                  </div>
                  <div className="hidden text-left text-xs md:block">
                    <p className="leading-none font-semibold text-foreground">
                      {sellerName || t("common.loading")}
                    </p>
                  </div>
                  <ChevronDown size={12} className={`text-muted-foreground transition-transform ${userMenuOpen ? "rotate-180" : ""}`} />
                </button>

                {userMenuOpen && (
                  <div className="absolute top-full right-0 z-50 mt-2 w-56 rounded-xl border border-border bg-card p-1.5 shadow-xl animate-slide-down">
                    <div className="mb-1 border-b border-border/60 px-3 py-2">
                      <p className="text-xs font-semibold text-foreground">
                        {selectedStore?.name ?? "—"}
                      </p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {profile?.email ?? "—"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => { setUserMenuOpen(false); navigate("/store"); }}
                      className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-foreground transition-colors hover:bg-muted"
                    >
                      <StoreIcon size={14} />
                      Paramètres de la boutique
                    </button>
                    <button
                      type="button"
                      onClick={() => { setUserMenuOpen(false); navigate("/settings"); }}
                      className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-foreground transition-colors hover:bg-muted"
                    >
                      <Settings size={14} />
                      Préférences du compte
                    </button>
                    <div className="my-1 border-t border-border/60" />
                    <button
                      type="button"
                      onClick={() => void logout()}
                      disabled={logoutPending}
                      className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-rose-600 transition-colors hover:bg-rose-500/10 disabled:opacity-50"
                    >
                      {logoutPending ? <Loader2 size={14} className="animate-spin" /> : <LogOut size={14} />}
                      Déconnexion
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>

          {mobileSearchOpen && (
            <div className="relative border-b border-border/80 bg-card px-3 py-2 sm:hidden">
              <Search size={15} className="pointer-events-none absolute top-1/2 left-6 -translate-y-1/2 text-muted-foreground" />
              <input
                ref={mobileSearchInputRef}
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && searchResults[0]) {
                    event.preventDefault()
                    openSearchResult(searchResults[0].path)
                  }
                }}
                placeholder="Rechercher une page…"
                aria-label="Rechercher une page"
                className="w-full rounded-xl border border-border/60 bg-muted/50 py-2 pr-3 pl-9 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
              />
              <div className="mt-2">{renderSearchResults(openSearchResult)}</div>
            </div>
          )}

          <main id="seller-main-content" tabIndex={-1} className="flex-1 overflow-y-auto outline-none">
            {logoutError && (
              <div role="alert" className="mx-4 mt-4 rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 sm:mx-6 dark:text-rose-400">
                {logoutError}
              </div>
            )}
            <Outlet />
          </main>
        </div>
      </div>
    </TutorialProvider>
  )
}
export default Shell
