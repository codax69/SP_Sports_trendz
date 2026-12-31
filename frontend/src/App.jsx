import { Suspense, lazy, useEffect } from "react";

import { Route, Routes, useLocation, useNavigate } from "react-router-dom";

import { useDispatch, useSelector } from "react-redux";

import { setOnAuthExpired } from './api/client'
import AdminLayout from './components/AdminLayout'
import Layout from './components/Layout'
import Loading from './components/Loading'
import ProtectedRoute from './components/ProtectedRoute'
import SmoothScroll from './components/SmoothScroll'
import { clearAuth, restoreSession } from './store/authSlice'
import { fetchCart, resetCart } from './store/cartSlice'

const Home = lazy(() => import('./pages/Home'))
const Products = lazy(() => import('./pages/Products'))
const ProductDetail = lazy(() => import('./pages/ProductDetail'))
const Login = lazy(() => import('./pages/Login'))
const Register = lazy(() => import('./pages/Register'))
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'))
const ResetPassword = lazy(() => import('./pages/ResetPassword'))
const Cart = lazy(() => import('./pages/Cart'))
const Checkout = lazy(() => import('./pages/Checkout'))
const PaymentResult = lazy(() => import('./pages/PaymentResult'))
const Orders = lazy(() => import('./pages/Orders'))
const OrderDetail = lazy(() => import('./pages/OrderDetail'))
const Profile = lazy(() => import('./pages/Profile'))
const StaticPage = lazy(() => import('./pages/StaticPage'))
const NotFound = lazy(() => import('./pages/NotFound'))
const AdminLogin = lazy(() => import('./pages/admin/AdminLogin'))
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'))
const AdminOrders = lazy(() => import('./pages/admin/AdminOrders'))
const AdminOrderDetail = lazy(() => import('./pages/admin/AdminOrderDetail'))
const AdminProducts = lazy(() => import('./pages/admin/AdminProducts'))
const AdminCategories = lazy(() => import('./pages/admin/AdminCategories'))
const AdminCustomers = lazy(() => import('./pages/admin/AdminCustomers'))
const AdminPayments = lazy(() => import('./pages/admin/AdminPayments'))
const AdminAuditLog = lazy(() => import('./pages/admin/AdminAuditLog'))

function withAuth(element) {
  return <ProtectedRoute>{element}</ProtectedRoute>;
}

function withStaff(element) {
  return <ProtectedRoute requireStaff>{element}</ProtectedRoute>
}

export default function App() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useSelector((state) => state.auth);

  useEffect(() => {
    dispatch(restoreSession());
  }, [dispatch]);

  useEffect(() => {
    setOnAuthExpired(() => {
      dispatch(clearAuth());
      dispatch(resetCart());
      const next = encodeURIComponent(location.pathname + location.search);
      navigate(`/login?next=${next}`, { replace: true });
    });
  }, [dispatch, navigate, location]);

  useEffect(() => {
    if (user) dispatch(fetchCart());
    else dispatch(resetCart());
  }, [dispatch, user]);

  return (
    <SmoothScroll>
      <Suspense fallback={<Loading label="Loading page..." />}>
        <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/products" element={<Products />} />
          <Route path="/products/:slug" element={<ProductDetail />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/cart" element={withAuth(<Cart />)} />
          <Route path="/checkout" element={withAuth(<Checkout />)} />
          <Route
            path="/orders/:orderNumber/result"
            element={withAuth(<PaymentResult />)}
          />
          <Route path="/orders" element={withAuth(<Orders />)} />
          <Route
            path="/orders/:orderNumber"
            element={withAuth(<OrderDetail />)}
          />
          <Route path="/profile" element={withAuth(<Profile />)} />
          <Route path="/privacy" element={<StaticPage pageKey="privacy" />} />
          <Route path="/terms" element={<StaticPage pageKey="terms" />} />
          <Route path="/returns" element={<StaticPage pageKey="returns" />} />
          <Route path="/shipping" element={<StaticPage pageKey="shipping" />} />
          <Route path="/contact" element={<StaticPage pageKey="contact" />} />
          <Route path="*" element={<NotFound />} />
        </Route>

        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={withStaff(<AdminLayout />)}>
          <Route index element={<AdminDashboard />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="orders/:orderNumber" element={<AdminOrderDetail />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="categories" element={<AdminCategories />} />
          <Route path="customers" element={<AdminCustomers />} />
          <Route path="payments" element={<AdminPayments />} />
          <Route path="audit-log" element={<AdminAuditLog />} />
        </Route>
        </Routes>
      </Suspense>
    </SmoothScroll>
  );
}
