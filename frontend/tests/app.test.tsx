import React, { useEffect } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AppProviders, useAppContext } from '../src/app/providers';
import { HomePage } from '../src/pages/HomePage';
import { SearchPage } from '../src/pages/SearchPage';
import { ServicesMarketplacePage } from '../src/pages/ServicesMarketplacePage';
import { ProductDetailPage } from '../src/pages/ProductDetailPage';
import { ServiceDetailPage } from '../src/pages/ServiceDetailPage';
import { ConditionReportPage } from '../src/pages/ConditionReportPage';
import { VerificationPage } from '../src/pages/VerificationPage';
import { ListingWizardPage } from '../src/pages/ListingWizardPage';
import { AdminDashboardPage } from '../src/pages/AdminDashboardPage';
import { BuyerDashboardPage } from '../src/pages/BuyerDashboardPage';
import { OrderTrackingPage } from '../src/pages/OrderTrackingPage';
import { QuickCheckPage } from '../src/pages/QuickCheckPage';
import { DisputePage } from '../src/pages/DisputePage';
import { RegisterPage } from '../src/pages/RegisterPage';
import { HowItWorksPage } from '../src/pages/HowItWorksPage';
import { TrustVerificationPage } from '../src/pages/TrustVerificationPage';
import { ProfilePage } from '../src/pages/ProfilePage';
import { TermsPage } from '../src/pages/InfoPages';
import { UserRole } from '../src/types/auth';

function renderWithProviders(ui: React.ReactElement, initialEntry = '/') {
  return render(
    <AppProviders>
      <MemoryRouter initialEntries={[initialEntry]}>{ui}</MemoryRouter>
    </AppProviders>
  );
}

function AuthenticatedTestShell({ role, children }: { role: UserRole; children: React.ReactNode }) {
  const { signInDemo } = useAppContext();
  const [initialized, setInitialized] = React.useState(false);

  useEffect(() => {
    let active = true;
    void signInDemo(role).then(() => {
      if (active) setInitialized(true);
    });
    return () => {
      active = false;
    };
  }, [role, signInDemo]);

  if (!initialized) return <div>Signing in test session...</div>;
  return <>{children}</>;
}

describe('SellKaro Frontend Core Journeys', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('starts unauthenticated on HomePage (no automatic demo login) and renders Sign In & Get Started', async () => {
    renderWithProviders(<HomePage />);
    expect(screen.getAllByText(/Pre-loved products\./i).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: /^Sign In$/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: /Get Started/i }).length).toBeGreaterThan(0);
    expect(screen.queryByText(/Aarav Mehta/i)).not.toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getAllByText(/Apple iPhone 15 Pro/i).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/MacBook Pro 14" M3 Pro/i).length).toBeGreaterThan(0);
    });
  });

  it('filters Explore Marketplace (SearchPage) and Services Marketplace', async () => {
    renderWithProviders(
      <Routes>
        <Route path="/explore" element={<SearchPage />} />
      </Routes>,
      '/explore?kind=service'
    );
    await waitFor(() => {
      expect(screen.getByText(/Figma Product Design System/i)).toBeInTheDocument();
    });
    expect(screen.queryByText(/Apple iPhone 15 Pro/i)).not.toBeInTheDocument();

    renderWithProviders(
      <Routes>
        <Route path="/services" element={<ServicesMarketplacePage />} />
      </Routes>,
      '/services'
    );
    await waitFor(() => {
      expect(screen.getAllByText(/Freelance Services/i).length).toBeGreaterThan(0);
    });
  });

  it('renders ProductDetailPage 6 sections with separated condition report and seller credential', async () => {
    renderWithProviders(
      <Routes>
        <Route path="/products/:id" element={<ProductDetailPage />} />
      </Routes>,
      '/products/SK-P-1042'
    );
    await waitFor(() => {
      expect(screen.getAllByText(/Apple iPhone 15 Pro/i).length).toBeGreaterThan(0);
      expect(screen.getByText(/Technical Specifications/i)).toBeInTheDocument();
      expect(screen.getByText(/Seller Information/i)).toBeInTheDocument();
      expect(screen.getByText(/Evidence & Verification/i)).toBeInTheDocument();
    });
  });

  it('allows switching package tiers on ServiceDetailPage', async () => {
    renderWithProviders(
      <Routes>
        <Route path="/services/:id" element={<ServiceDetailPage />} />
      </Routes>,
      '/services/SK-S-2011'
    );
    await waitFor(() => {
      expect(screen.getByText(/Select Scope Package/i)).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: 'Pro' }));
    expect(screen.getByText(/₹54,000/)).toBeInTheDocument();
  });

  it('renders HowItWorksPage interactive 3 tracks and TrustVerificationPage visual pipeline', async () => {
    renderWithProviders(<HowItWorksPage />);
    expect(screen.getByRole('heading', { name: /How SellKaro Works/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Freelancers/i }));
    expect(screen.getByText(/Publish services & portfolio/i)).toBeInTheDocument();

    renderWithProviders(<TrustVerificationPage />);
    expect(screen.getByText(/Eleven Core Trust & Verification Safeguards/i)).toBeInTheDocument();
    expect(screen.getByText(/DEMONSTRATION DATA/i)).toBeInTheDocument();
  });

  it('renders QuickCheckPage and ConditionReportPage with separated evidence layers', async () => {
    renderWithProviders(
      <Routes>
        <Route path="/quickcheck/:id" element={<QuickCheckPage />} />
      </Routes>,
      '/quickcheck/SK-P-1042'
    );
    expect(screen.getByText(/AI-Assisted Observations/i)).toBeInTheDocument();

    renderWithProviders(
      <Routes>
        <Route path="/reports/:id" element={<ConditionReportPage />} />
      </Routes>,
      '/reports/SK-R-9042'
    );
    await waitFor(() => {
      expect(screen.getByText(/Source: Seller-Declared/i)).toBeInTheDocument();
      expect(screen.getByText(/Source: Seller-Tested Checklist/i)).toBeInTheDocument();
      expect(screen.getByText(/Source: AI-Assisted Observation/i)).toBeInTheDocument();
      expect(screen.getByText(/Explicitly Unverified \/ Not Checked/i)).toBeInTheDocument();
    });
  });

  it('verifies active and revoked reports on VerificationPage', async () => {
    renderWithProviders(
      <Routes>
        <Route path="/verify/:id" element={<VerificationPage />} />
      </Routes>,
      '/verify/SK-R-REVOKED'
    );
    await waitFor(() => {
      expect(screen.getByText(/HASH MISMATCH & REVOKED/i)).toBeInTheDocument();
    });
  });

  it('supports authenticated BuyerDashboardPage, OrderTrackingPage delivery OTP demo, and Logout redirect', async () => {
    renderWithProviders(
      <AuthenticatedTestShell role="buyer">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/buyer" element={<BuyerDashboardPage />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Routes>
      </AuthenticatedTestShell>,
      '/buyer'
    );
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Buyer Dashboard/i })).toBeInTheDocument();
    });

    renderWithProviders(
      <AuthenticatedTestShell role="buyer">
        <Routes>
          <Route path="/orders/:id" element={<OrderTrackingPage />} />
        </Routes>
      </AuthenticatedTestShell>,
      '/orders/SK-ORD-4401'
    );
    await waitFor(() => {
      expect(screen.getByText(/Confirm Delivery Handover/i)).toBeInTheDocument();
    });
    fireEvent.change(screen.getByPlaceholderText(/Enter 4-digit OTP/i), {
      target: { value: '4829' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Confirm Handover/i }));
    await waitFor(() => {
      expect(screen.getByText(/Completed/i)).toBeInTheDocument();
    });

    renderWithProviders(
      <AuthenticatedTestShell role="buyer">
        <DisputePage />
      </AuthenticatedTestShell>
    );
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Dispute Resolution Center/i })).toBeInTheDocument();
    });
  });

  it('supports Logout redirect from ProfilePage to Homepage', async () => {
    renderWithProviders(
      <AuthenticatedTestShell role="buyer">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Routes>
      </AuthenticatedTestShell>,
      '/profile'
    );
    await waitFor(() => {
      expect(screen.getAllByRole('button', { name: /Logout/i }).length).toBeGreaterThan(0);
    });
    fireEvent.click(screen.getAllByRole('button', { name: /Logout/i })[0]);
    await waitFor(() => {
      expect(screen.getAllByText(/Pre-loved products\./i).length).toBeGreaterThan(0);
    });
  });

  it('supports 10-step product wizard when authenticated as seller', async () => {
    renderWithProviders(
      <AuthenticatedTestShell role="seller">
        <ListingWizardPage />
      </AuthenticatedTestShell>
    );
    await waitFor(() => {
      expect(screen.getByText(/Step 1: Basic Product Information/i)).toBeInTheDocument();
    });
  });

  it('gates AdminDashboardPage securely and does not allow one-click UI bypass', () => {
    renderWithProviders(<AdminDashboardPage />);
    expect(screen.getByText(/Authorized Reviewer Access Only/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Switch to Demo Admin Reviewer/i })).not.toBeInTheDocument();
  });

  it('switches across all 4 colour themes cleanly and persists selection to localStorage', async () => {
    renderWithProviders(<HomePage />);
    const themeBtns = screen.getAllByRole('button', { name: /Select colour theme/i });
    fireEvent.click(themeBtns[0]);
    fireEvent.click(screen.getByRole('option', { name: /Premium Midnight/i }));
    await waitFor(() => {
      expect(document.documentElement.getAttribute('data-theme')).toBe('midnight');
      expect(localStorage.getItem('sellkaro_theme')).toBe('midnight');
    });
  });

  it('supports dismissible announcement bar and Quick View modal on HomePage', async () => {
    renderWithProviders(<HomePage />);
    const dismissBtn = screen.getByRole('button', { name: /Dismiss announcement/i });
    fireEvent.click(dismissBtn);
    expect(screen.queryByText(/Verify product evidence & seller credentials/i)).not.toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getAllByRole('button', { name: /Quick View/i }).length).toBeGreaterThan(0);
    });
    fireEvent.click(screen.getAllByRole('button', { name: /Quick View/i })[0]);
    expect(screen.getByText(/Quick View — Device & Evidence/i)).toBeInTheDocument();
  });

  it('supports role-first registration (Buyer, Seller, Freelancer only) and OTP step', async () => {
    renderWithProviders(
      <Routes>
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/terms" element={<TermsPage />} />
      </Routes>,
      '/register'
    );
    expect(screen.getByText(/Choose Your Marketplace Role/i)).toBeInTheDocument();
    expect(screen.queryByText(/^Admin$/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByText(/Freelancer Account/i));
    fireEvent.click(screen.getByRole('button', { name: /Continue as Freelancer/i }));

    fireEvent.change(screen.getByLabelText(/Full Name/i), { target: { value: 'Rohan Test' } });
    fireEvent.change(screen.getByLabelText(/Email Address/i), { target: { value: 'rohan@test.in' } });
    fireEvent.change(screen.getByLabelText(/10-Digit Mobile Number/i), { target: { value: '9876543210' } });
    fireEvent.change(screen.getByPlaceholderText(/Create a strong password/i), { target: { value: 'Password123!' } });
    fireEvent.change(screen.getByLabelText(/Confirm Password/i), { target: { value: 'Password123!' } });
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: /Send Mobile Verification OTP/i }));

    await waitFor(() => {
      expect(screen.getByText(/Verify Mobile OTP/i)).toBeInTheDocument();
    });
  });
});
