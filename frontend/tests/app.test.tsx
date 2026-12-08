import { describe, expect, it } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AppProviders } from '../src/app/providers';
import { HomePage } from '../src/pages/HomePage';
import { SearchPage } from '../src/pages/SearchPage';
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

function renderWithProviders(ui: React.ReactElement, initialEntry = '/') {
  return render(
    <AppProviders>
      <MemoryRouter initialEntries={[initialEntry]}>{ui}</MemoryRouter>
    </AppProviders>
  );
}

describe('SellKaro Frontend Core Journeys', () => {
  it('renders the dual marketplace HomePage with products and online services', async () => {
    renderWithProviders(<HomePage />);
    expect(screen.getByText(/Buy with confidence/i)).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getAllByText(/Apple iPhone 15 Pro/i).length).toBeGreaterThan(0);
      expect(screen.getByText(/React \+ TypeScript Frontend Architecture/i)).toBeInTheDocument();
    });
  });

  it('filters SearchPage across products and online services', async () => {
    renderWithProviders(
      <Routes>
        <Route path="/search" element={<SearchPage />} />
      </Routes>,
      '/search?kind=service'
    );
    await waitFor(() => {
      expect(screen.getByText(/Figma Product Design System/i)).toBeInTheDocument();
    });
    expect(screen.queryByText(/Apple iPhone 15 Pro/i)).not.toBeInTheDocument();
  });

  it('renders ProductDetailPage with separated condition report and seller credential', async () => {
    renderWithProviders(
      <Routes>
        <Route path="/products/:id" element={<ProductDetailPage />} />
      </Routes>,
      '/products/SK-P-1042'
    );
    await waitFor(() => {
      expect(screen.getByText(/Apple iPhone 15 Pro/i)).toBeInTheDocument();
      expect(screen.getByText(/Seller Identity Credential/i)).toBeInTheDocument();
      expect(screen.getByText(/Open Full Report/i)).toBeInTheDocument();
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

  it('supports BuyerDashboardPage, OrderTrackingPage delivery OTP demo, and DisputePage', async () => {
    renderWithProviders(<BuyerDashboardPage />);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Buyer Dashboard/i })).toBeInTheDocument();
    });

    renderWithProviders(
      <Routes>
        <Route path="/orders/:id" element={<OrderTrackingPage />} />
      </Routes>,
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

    renderWithProviders(<DisputePage />);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Dispute Resolution Center/i })).toBeInTheDocument();
    });
  });

  it('supports switching between product and service modes in ListingWizardPage', () => {
    renderWithProviders(<ListingWizardPage />);
    expect(screen.getByText(/Create Listing or Online Service/i)).toBeInTheDocument();
    fireEvent.click(screen.getByText(/Online Digital Service/i));
    expect(screen.getByLabelText(/Service Title/i)).toBeInTheDocument();
  });

  it('gates AdminDashboardPage for non-admin users and allows demo reviewer switch', async () => {
    renderWithProviders(<AdminDashboardPage />);
    expect(screen.getByText(/Reviewer Role Required/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Switch to Demo Admin Reviewer/i }));
    await waitFor(() => {
      expect(screen.getByText(/Trust Governance & Review Queue/i)).toBeInTheDocument();
    });
  });
});
