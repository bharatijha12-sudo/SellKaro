import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { TRUST_NOTICES } from '../../config/constants';

export function Footer() {
  return (
    <footer className="mt-20 border-t border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[var(--sk-trust)]" />
              <p className="font-display text-lg font-extrabold text-[var(--sk-text-primary)]">
                SellKaro
              </p>
            </div>
            <p className="mt-1 text-xs font-semibold text-[var(--sk-text-brand)]">
              Pre-loved products. Verified people. Transactions you can trust.
            </p>
            <p className="mt-3 max-w-md text-xs leading-relaxed text-[var(--sk-text-secondary)]">
              {TRUST_NOTICES.noDefectGuarantee}
            </p>
            <p className="mt-2 max-w-md text-[11px] text-[var(--sk-text-muted)]">
              {TRUST_NOTICES.hashLimitation}
            </p>
          </div>

          <div className="md:col-span-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--sk-text-muted)]">
              SellKaro
            </h4>
            <ul className="mt-3 space-y-2 text-xs text-[var(--sk-text-secondary)]">
              <li>
                <Link to="/about" className="hover:text-[var(--sk-text-primary)]">
                  About
                </Link>
              </li>
              <li>
                <Link to="/how-it-works" className="hover:text-[var(--sk-text-primary)]">
                  How it works
                </Link>
              </li>
              <li>
                <Link to="/trust" className="hover:text-[var(--sk-text-primary)]">
                  Trust and verification
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-[var(--sk-text-primary)]">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--sk-text-muted)]">
              Marketplace
            </h4>
            <ul className="mt-3 space-y-2 text-xs text-[var(--sk-text-secondary)]">
              <li>
                <Link to="/explore" className="hover:text-[var(--sk-text-primary)]">
                  Explore products
                </Link>
              </li>
              <li>
                <Link to="/sell" className="hover:text-[var(--sk-text-primary)]">
                  Sell products
                </Link>
              </li>
              <li>
                <Link to="/services" className="hover:text-[var(--sk-text-primary)]">
                  Freelance services
                </Link>
              </li>
              <li>
                <Link to="/verify/SK-R-9042" className="hover:text-[var(--sk-text-primary)]">
                  QR hash verifier
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--sk-text-muted)]">
              Account
            </h4>
            <ul className="mt-3 space-y-2 text-xs text-[var(--sk-text-secondary)]">
              <li>
                <Link to="/login" className="hover:text-[var(--sk-text-primary)]">
                  Sign in
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-[var(--sk-text-primary)]">
                  Register
                </Link>
              </li>
              <li>
                <Link to="/buyer" className="hover:text-[var(--sk-text-primary)]">
                  Buyer dashboard
                </Link>
              </li>
              <li>
                <Link to="/seller" className="hover:text-[var(--sk-text-primary)]">
                  Seller dashboard
                </Link>
              </li>
              <li>
                <Link to="/freelancer" className="hover:text-[var(--sk-text-primary)]">
                  Freelancer dashboard
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--sk-text-muted)]">
              Support
            </h4>
            <ul className="mt-3 space-y-2 text-xs text-[var(--sk-text-secondary)]">
              <li>
                <Link to="/faq" className="hover:text-[var(--sk-text-primary)]">
                  FAQs
                </Link>
              </li>
              <li>
                <Link to="/seller-guidelines" className="hover:text-[var(--sk-text-primary)]">
                  Help
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="hover:text-[var(--sk-text-primary)]">
                  Privacy policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-[var(--sk-text-primary)]">
                  Terms and conditions
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-[var(--sk-border-subtle)] pt-6 text-[11px] text-[var(--sk-text-muted)] sm:flex-row sm:items-center">
          <span>SellKaro · Pre-loved Products &amp; Verified Freelance Services</span>
          <span>Transparency · Evidence Reports · Blockchain Integrity</span>
        </div>
      </div>
    </footer>
  );
}
