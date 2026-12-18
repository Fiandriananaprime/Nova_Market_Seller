import { lazy, Suspense } from "react"
import { Navigate, Route, Routes } from "react-router"
import { Loader2 } from "lucide-react"

import ProtectedRoute from "./components/ProtectedRoute"
import Shell from "./components/Shell"
import Login from "./pages/Login"
import { StoreProvider } from "./context/storeContext"

const Dashboard = lazy(() => import("./pages/Dashboard"))
const Subscription = lazy(() => import("./pages/Subscription"))
const AiAutomation = lazy(() => import("./pages/AiAutomation"))

const Orders = lazy(() => import("./pages/Orders"))
const Products = lazy(() => import("./pages/Products"))
const ProductDetail = lazy(() => import("./pages/ProductDetail"))
const Inventory = lazy(() => import("./pages/Inventory"))
const Customers = lazy(() => import("./pages/Customers"))
const Reviews = lazy(() => import("./pages/Reviews"))
const Store = lazy(() => import("./pages/Store"))
const Analytics = lazy(() => import("./pages/Analytics"))
const Settings = lazy(() => import("./pages/Settings"))
const DeliveryTracking = lazy(() => import("./features/delivery-tracking/pages/DeliveryTrackingPage"))

const Loading = () => {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-full flex-col items-center justify-center gap-3 p-6 text-muted-foreground"
    >
      <Loader2 size={26} className="animate-spin text-primary" aria-hidden="true" />
      <span className="text-xs font-medium">Chargement de l’espace marchand…</span>
    </div>
  )
}

const AppRoutes = () => {
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route element={<ProtectedRoute />}>
          <Route
            element={
              <StoreProvider>
                <Shell />
              </StoreProvider>
            }
          >
            <Route path="/" element={<Dashboard />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/deliveries" element={<DeliveryTracking />} />
            <Route path="/products" element={<Products />} />
            <Route path="/products/:id" element={<ProductDetail />} />
            <Route path="/inventory" element={<Inventory />} />
            <Route path="/customers" element={<Customers />} />
            <Route path="/reviews" element={<Reviews />} />
            <Route path="/store" element={<Store />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/subscription" element={<Subscription />} />
            <Route path="/ai-automation" element={<AiAutomation />} />
          </Route>
        </Route>

        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Suspense>
  )
}
export default AppRoutes
