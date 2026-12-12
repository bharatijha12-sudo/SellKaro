import { Link } from 'react-router-dom';
import { ShoppingBag, Trash2, ArrowRight } from 'lucide-react';
import { BuyerLayout } from '../layouts/BuyerLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/feedback/EmptyState';
import { useAppContext } from '../app/providers';
import { formatInr } from '../lib/formatters';

export function CartPage() {
  const { cart, removeFromCart, clearCart } = useAppContext();
  const total = cart.reduce((sum, item) => sum + item.priceInr, 0);

  return (
    <BuyerLayout>
      <div className="mb-6 flex items-center justify-between border-b border-[var(--sk-border-subtle)] pb-4">
        <div>
          <h1 className="flex items-center gap-2 font-display text-2xl font-bold">
            <ShoppingBag className="h-5 w-5 text-[var(--sk-text-brand)]" /> Shopping Cart (
            {cart.length})
          </h1>
          <p className="mt-1 text-xs text-[var(--sk-text-secondary)]">
            Review devices and condition reports before simulated sandbox checkout.
          </p>
        </div>
        {cart.length > 0 && (
          <Button variant="ghost" size="sm" onClick={clearCart}>
            Clear Cart
          </Button>
        )}
      </div>

      {cart.length === 0 ? (
        <EmptyState
          title="Your cart is empty"
          description="Add a verified second-hand device to start the checkout and Delivery OTP flow."
          action={
            <Link to="/search?kind=product">
              <Button>Browse Electronics</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            {cart.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-4 rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-4 shadow-card sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-4">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="h-20 w-24 rounded-[var(--sk-radius-md)] object-cover"
                  />
                  <div>
                    <Badge tone="neutral">{item.kind === 'product' ? 'Electronics' : 'Service'}</Badge>
                    <h2 className="mt-1 font-display text-sm font-bold">{item.title}</h2>
                    <p className="text-xs text-[var(--sk-text-muted)]">Seller: {item.sellerName}</p>
                    {item.reportId && (
                      <Link
                        to={`/reports/${item.reportId}`}
                        className="mt-1 inline-block font-mono text-[11px] font-semibold text-[var(--sk-text-brand)] hover:underline"
                      >
                        Report: {item.reportId}
                      </Link>
                    )}
                  </div>
                </div>
                <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                  <p className="font-display text-lg font-bold tabular-nums">
                    {formatInr(item.priceInr)}
                  </p>
                  <button
                    type="button"
                    onClick={() => removeFromCart(item.id)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[var(--sk-danger)] hover:underline"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card lg:col-span-4 lg:self-start">
            <h2 className="font-display text-base font-bold">Order Summary</h2>
            <div className="mt-4 flex justify-between border-t border-[var(--sk-border-subtle)] pt-4 font-display text-lg font-bold">
              <span>Total (Sandbox)</span>
              <span className="tabular-nums">{formatInr(total)}</span>
            </div>
            <Link to="/checkout" className="mt-5 block">
              <Button fullWidth size="lg">
                Proceed to Checkout <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      )}
    </BuyerLayout>
  );
}
