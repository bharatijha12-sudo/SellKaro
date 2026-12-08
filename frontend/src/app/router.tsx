import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { HomePage } from '../pages/HomePage';
import { SearchPage } from '../pages/SearchPage';
import { ProductDetailPage } from '../pages/ProductDetailPage';
import { ServiceDetailPage } from '../pages/ServiceDetailPage';
import { SellerProfilePage } from '../pages/SellerProfilePage';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';
import { BuyerDashboardPage } from '../pages/BuyerDashboardPage';
import { CheckoutPage } from '../pages/CheckoutPage';
import { OrderTrackingPage } from '../pages/OrderTrackingPage';
import { SellerDashboardPage } from '../pages/SellerDashboardPage';
import { ListingWizardPage } from '../pages/ListingWizardPage';
import { QuickCheckPage } from '../pages/QuickCheckPage';
import { ConditionReportPage } from '../pages/ConditionReportPage';
import { VerificationPage } from '../pages/VerificationPage';
import { DisputePage } from '../pages/DisputePage';
import { AdminDashboardPage } from '../pages/AdminDashboardPage';
import { NotFoundPage } from '../pages/NotFoundPage';

export const routes = [
  { path: '/', element: <HomePage /> },
  { path: '/search', element: <SearchPage /> },
  { path: '/products/:id', element: <ProductDetailPage /> },
  { path: '/services/:id', element: <ServiceDetailPage /> },
  { path: '/sellers/:id', element: <SellerProfilePage /> },
  { path: '/login', element: <LoginPage /> },
  { path: '/register', element: <RegisterPage /> },
  { path: '/buyer', element: <BuyerDashboardPage /> },
  { path: '/checkout', element: <CheckoutPage /> },
  { path: '/orders/:id', element: <OrderTrackingPage /> },
  { path: '/seller', element: <SellerDashboardPage /> },
  { path: '/seller/new', element: <ListingWizardPage /> },
  { path: '/quickcheck/:id', element: <QuickCheckPage /> },
  { path: '/reports/:id', element: <ConditionReportPage /> },
  { path: '/verify/:id', element: <VerificationPage /> },
  { path: '/disputes', element: <DisputePage /> },
  { path: '/admin', element: <AdminDashboardPage /> },
  { path: '*', element: <NotFoundPage /> },
];

const router = createBrowserRouter(routes);

export function AppRouter() {
  return <RouterProvider router={router} />;
}
