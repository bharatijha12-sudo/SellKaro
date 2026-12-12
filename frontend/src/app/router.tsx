import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { HomePage } from '../pages/HomePage';
import { SearchPage } from '../pages/SearchPage';
import { CategoryPage } from '../pages/CategoryPage';
import { ProductDetailPage } from '../pages/ProductDetailPage';
import { ServicesMarketplacePage } from '../pages/ServicesMarketplacePage';
import { ServiceDetailPage } from '../pages/ServiceDetailPage';
import { SellerProfilePage } from '../pages/SellerProfilePage';
import { HowItWorksPage } from '../pages/HowItWorksPage';
import { TrustVerificationPage } from '../pages/TrustVerificationPage';
import {
  AboutPage,
  ContactPage,
  FaqPage,
  PrivacyPolicyPage,
  SellerGuidelinesPage,
  TermsPage,
} from '../pages/InfoPages';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';
import { ProfilePage } from '../pages/ProfilePage';
import { BuyerDashboardPage } from '../pages/BuyerDashboardPage';
import { WishlistPage } from '../pages/WishlistPage';
import { CartPage } from '../pages/CartPage';
import { CheckoutPage } from '../pages/CheckoutPage';
import { OrderTrackingPage } from '../pages/OrderTrackingPage';
import { SellerDashboardPage } from '../pages/SellerDashboardPage';
import { FreelancerDashboardPage } from '../pages/FreelancerDashboardPage';
import { ListingWizardPage } from '../pages/ListingWizardPage';
import { QuickCheckPage } from '../pages/QuickCheckPage';
import { ConditionReportPage } from '../pages/ConditionReportPage';
import { VerificationPage } from '../pages/VerificationPage';
import { DisputePage } from '../pages/DisputePage';
import { AdminDashboardPage } from '../pages/AdminDashboardPage';
import { NotFoundPage } from '../pages/NotFoundPage';

export const routes = [
  { path: '/', element: <HomePage /> },
  { path: '/explore', element: <SearchPage /> },
  { path: '/search', element: <SearchPage /> },
  { path: '/categories', element: <CategoryPage /> },
  { path: '/categories/:slug', element: <CategoryPage /> },
  { path: '/products/:id', element: <ProductDetailPage /> },
  { path: '/services', element: <ServicesMarketplacePage /> },
  { path: '/services/:id', element: <ServiceDetailPage /> },
  { path: '/sellers/:id', element: <SellerProfilePage /> },
  { path: '/about', element: <AboutPage /> },
  { path: '/how-it-works', element: <HowItWorksPage /> },
  { path: '/trust', element: <TrustVerificationPage /> },
  { path: '/faq', element: <FaqPage /> },
  { path: '/seller-guidelines', element: <SellerGuidelinesPage /> },
  { path: '/privacy', element: <PrivacyPolicyPage /> },
  { path: '/terms', element: <TermsPage /> },
  { path: '/contact', element: <ContactPage /> },
  { path: '/login', element: <LoginPage /> },
  { path: '/register', element: <RegisterPage /> },
  { path: '/profile', element: <ProfilePage /> },
  { path: '/buyer', element: <BuyerDashboardPage /> },
  { path: '/wishlist', element: <WishlistPage /> },
  { path: '/cart', element: <CartPage /> },
  { path: '/checkout', element: <CheckoutPage /> },
  { path: '/orders/:id', element: <OrderTrackingPage /> },
  { path: '/seller', element: <SellerDashboardPage /> },
  { path: '/freelancer', element: <FreelancerDashboardPage /> },
  { path: '/sell', element: <ListingWizardPage /> },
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
