import { Link } from 'react-router-dom';
import { TRUST_NOTICES } from '../../config/constants';

export function Footer() {
  return (
    <footer className="mt-16 border-t border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <p className="font-display text-base font-bold text-[var(--sk-text-primary)]">
              SellKaro
            </p>
            <p className="mt-2 max-w-md text-xs leading-relaxed text-[var(--sk-text-secondary)]">
              {TRUST_NOTICES.noDefectGuarantee}
            </p>
            <p className="mt-2 max-w-md text-[11px] text-[var(--sk-text-muted)]">
              {TRUST_NOTICES.hashLimitation}
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--sk-text-muted)]">
              Marketplace
            </h4>
            <ul className="mt-3 space-y-2 text-xs text-[var(--sk-text-secondary)]">
              <li>
                <Link to="/search?kind=product" className="hover:text-[var(--sk-text-primary)]">
                  Second-Hand Electronics
                </Link>
              </li>
              <li>
                <Link to="/search?kind=service" className="hover:text-[var(--sk-text-primary)]">
                  Online Freelance Services
                </Link>
              </li>
              <li>
                <Link to="/seller/new" className="hover:text-[var(--sk-text-primary)]">
                  Create Listing / Service
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--sk-text-muted)]">
              Trust &amp; Governance
            </h4>
            <ul className="mt-3 space-y-2 text-xs text-[var(--sk-text-secondary)]">
              <li>
                <Link to="/quickcheck/SK-P-1042" className="hover:text-[var(--sk-text-primary)]">
                  AI QuickCheck Review
                </Link>
              </li>
              <li>
                <Link to="/reports/SK-R-9042" className="hover:text-[var(--sk-text-primary)]">
                  Sample Condition Report
                </Link>
              </li>
              <li>
                <Link to="/verify/SK-R-9042" className="hover:text-[var(--sk-text-primary)]">
                  QR / Hash Verifier
                </Link>
              </li>
              <li>
                <Link to="/disputes" className="hover:text-[var(--sk-text-primary)]">
                  Dispute Resolution Center
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-2 border-t border-[var(--sk-border-subtle)] pt-6 text-[11px] text-[var(--sk-text-muted)] sm:flex-row sm:items-center">
          <span>SellKaro Frontend · React + TypeScript + Tailwind</span>
          <span>All OTP, KYC, Checkout &amp; Polygon Testnet proofs are DEMO simulations.</span>
        </div>
      </div>
    </footer>
  );
}
