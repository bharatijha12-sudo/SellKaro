import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MapPin, ShieldCheck, Trash2 } from 'lucide-react';
import { BuyerLayout } from '../layouts/BuyerLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { EmptyState } from '../components/feedback/EmptyState';
import { AddressMapPicker } from '../features/orders/AddressMapPicker';
import { TrustNoticeBanner } from '../features/trust/TrustNoticeBanner';
import { useAppContext } from '../app/providers';
import { TRUST_NOTICES } from '../config/constants';
import { formatInr } from '../lib/formatters';
import { isValidPinCode } from '../lib/validators';
import { orderService } from '../services/orderService';
import { isLiveApiConfigured } from '../services/apiClient';
import { Order } from '../types/order';

export function CheckoutPage() {
  const { user, cart, removeFromCart, clearCart, addresses, addAddress, pushToast } = useAppContext();
  const navigate = useNavigate();

  const hasProduct = cart.some((item) => item.kind === 'product');
  const [selectedAddressId, setSelectedAddressId] = useState(addresses[0]?.id ?? '');
  const [newLine1, setNewLine1] = useState('14, Church Street, Shanthala Nagar');
  const [newCity, setNewCity] = useState('Bengaluru');
  const [newPin, setNewPin] = useState('560001');
  const [pinCheckMsg, setPinCheckMsg] = useState<string | null>(null);
  const [coords, setCoords] = useState({ lat: 12.9756, lng: 77.605 });
  const [confirmedConsistency, setConfirmedConsistency] = useState(false);
  const [placing, setPlacing] = useState(false);

  const subtotal = cart.reduce((sum, item) => sum + item.priceInr, 0);

  const handleVerifyPin = async () => {
    if (!isValidPinCode(newPin)) {
      setPinCheckMsg('Invalid 6-digit Indian PIN code.');
      return;
    }
    const payload = {
      label: `${newCity} (${newPin})`,
      recipientName: user?.name ?? 'Demo Buyer',
      line1: newLine1,
      city: newCity,
      state: 'India',
      pinCode: newPin,
      lat: coords.lat,
      lng: coords.lng,
    };

    try {
      const saved = isLiveApiConfigured()
        ? await orderService.saveAddress(payload)
        : { ...payload, id: `addr-${Date.now()}`, serviceable: true };
      addAddress(saved);
      setSelectedAddressId(saved.id);
      setPinCheckMsg(`PIN ${newPin} saved and serviceable for OTP handover.`);
    } catch {
      const fallback = { ...payload, id: `addr-${Date.now()}`, serviceable: true };
      addAddress(fallback);
      setSelectedAddressId(fallback.id);
      setPinCheckMsg(`PIN ${newPin} is serviceable for handover demo.`);
    }
  };

  const handlePlaceDemoOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    if (hasProduct && !confirmedConsistency) {
      pushToast({
        tone: 'warn',
        title: 'Confirm delivery address consistency',
        description: 'Check the confirmation box before placing a physical product order.',
      });
      return;
    }

    setPlacing(true);
    try {
      const first = cart[0];
      const addr = addresses.find((a) => a.id === selectedAddressId) ?? addresses[0];
      const fallbackOrder: Order = {
        orderId: `SK-ORD-${Math.floor(4500 + Math.random() * 4000)}`,
        kind: first.kind,
        listingId: first.listingId,
        listingTitle:
          cart.length > 1 ? `${first.title} (+${cart.length - 1} more)` : first.title,
        packageName: first.packageName,
        buyerId: user?.id ?? 'usr-buyer-01',
        sellerId: first.sellerId,
        sellerName: first.sellerName,
        amountInr: subtotal,
        status: 'Placed (Demo)',
        createdAt: new Date().toISOString(),
        inspectionWindowEndsAt: new Date(Date.now() + 48 * 3600_000).toISOString(),
        deliveryAddress: first.kind === 'product' ? addr : undefined,
        deliveryOtpDemo: first.kind === 'product' ? '4829' : undefined,
        deliveryConfirmedDemo: false,
        reportId: first.reportId,
        milestones: [
          {
            id: 'm1',
            title: 'Demo Order Placed (Sandbox Payment)',
            timestamp: 'Just now',
            registryEvent: 'TransactionRegistry::ORDER_CREATED',
            completed: true,
          },
          {
            id: 'm2',
            title:
              first.kind === 'product'
                ? 'Seller Dispatch & Delivery OTP (4829)'
                : 'Milestone Kickoff',
            timestamp: 'Pending',
            registryEvent: 'TransactionRegistry::AWAITING_CONFIRMATION',
            completed: false,
          },
        ],
        isDemo: true,
      };

      const created = await orderService.placeDemoOrder(fallbackOrder);
      clearCart();
      pushToast({
        tone: 'trust',
        title: `Order ${created.orderId} created`,
        description: 'Sandbox checkout recorded — track dispatch & Delivery OTP below.',
      });
      navigate(`/orders/${created.orderId}`);
    } finally {
      setPlacing(false);
    }
  };

  return (
    <BuyerLayout>
      <div className="mb-6">
        <Badge tone="neutral">DEMO / SANDBOX CHECKOUT</Badge>
        <h1 className="mt-2 font-display text-2xl font-bold">Checkout &amp; Delivery Address</h1>
        <p className="mt-1 text-sm text-[var(--sk-text-secondary)]">
          Simulated checkout for inspected electronics. No real card numbers or fiat funds are
          collected.
        </p>
      </div>

      {cart.length === 0 ? (
        <EmptyState
          title="Your checkout bag is empty"
          description="Add an inspected device to test checkout, delivery OTP, and milestone tracking."
          action={
            <Link to="/search?kind=product">
              <Button>Browse Electronics</Button>
            </Link>
          }
        />
      ) : (
        <form onSubmit={handlePlaceDemoOrder} className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-5 shadow-card">
              <h2 className="font-display text-base font-semibold">Bag Items ({cart.length})</h2>
              <div className="mt-4 divide-y divide-[var(--sk-border-subtle)]">
                {cart.map((item) => (
                  <div key={item.id} className="flex items-center gap-4 py-3">
                    <img
                      src={item.image}
                      alt={item.title}
                      className="h-16 w-20 rounded-[var(--sk-radius-md)] object-cover"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <Badge tone="neutral">
                          {item.kind === 'product' ? 'Electronics' : 'Service Milestone'}
                        </Badge>
                        {item.packageName && (
                          <span className="text-xs text-[var(--sk-text-secondary)]">
                            {item.packageName}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-sm font-semibold">{item.title}</p>
                      <p className="text-xs text-[var(--sk-text-muted)]">
                        Seller: {item.sellerName}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-display text-sm font-bold tabular-nums">
                        {formatInr(item.priceInr)}
                      </p>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.id)}
                        className="mt-1 inline-flex items-center gap-1 text-[11px] text-[var(--sk-danger)] hover:underline"
                      >
                        <Trash2 className="h-3 w-3" /> Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {hasProduct && (
              <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-5 shadow-card space-y-4">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-[var(--sk-text-brand)]" />
                  <h2 className="font-display text-base font-semibold">
                    Delivery Address &amp; PIN Serviceability
                  </h2>
                </div>

                {addresses.length > 0 && (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {addresses.slice(0, 4).map((addr) => (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => setSelectedAddressId(addr.id)}
                        className={`rounded-[var(--sk-radius-md)] border p-3 text-left text-xs ${
                          selectedAddressId === addr.id
                            ? 'border-[var(--sk-bg-brand)] bg-[var(--sk-bg-brand-soft)]'
                            : 'border-[var(--sk-border-subtle)] bg-[var(--sk-bg-canvas)]'
                        }`}
                      >
                        <p className="font-semibold">{addr.label}</p>
                        <p className="mt-0.5 text-[11px] text-[var(--sk-text-secondary)]">
                          {addr.line1}, {addr.city} {addr.pinCode}
                        </p>
                      </button>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Input
                    label="Street Address"
                    value={newLine1}
                    onChange={(e) => setNewLine1(e.target.value)}
                  />
                  <Input label="City" value={newCity} onChange={(e) => setNewCity(e.target.value)} />
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                  <div className="flex-1">
                    <Input
                      label="6-Digit PIN Code"
                      value={newPin}
                      onChange={(e) => setNewPin(e.target.value)}
                      helper={pinCheckMsg ?? 'Check PIN serviceability & save address'}
                    />
                  </div>
                  <Button type="button" variant="secondary" onClick={() => void handleVerifyPin()}>
                    Save &amp; Verify PIN
                  </Button>
                </div>

                <AddressMapPicker lat={coords.lat} lng={coords.lng} onSelect={setCoords} />

                <TrustNoticeBanner kind="demo" customText={TRUST_NOTICES.addressLimitation} />

                <label className="flex items-start gap-2.5 text-xs text-[var(--sk-text-secondary)]">
                  <input
                    type="checkbox"
                    checked={confirmedConsistency}
                    onChange={(e) => setConfirmedConsistency(e.target.checked)}
                    className="mt-0.5 h-4 w-4"
                  />
                  <span>
                    I confirm this delivery address and map pin are accurate for OTP handover (Demo).
                  </span>
                </label>
              </div>
            )}
          </div>

          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card">
              <h2 className="font-display text-base font-semibold">Demo Payment Summary</h2>
              <dl className="mt-4 space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-[var(--sk-text-secondary)]">Subtotal</dt>
                  <dd className="font-medium tabular-nums">{formatInr(subtotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[var(--sk-text-secondary)]">Escrow / Registry Fee (Demo)</dt>
                  <dd className="font-medium text-[var(--sk-trust)]">₹0 (Sandbox)</dd>
                </div>
                <div className="flex justify-between border-t border-[var(--sk-border-subtle)] pt-3 font-display text-lg font-bold">
                  <dt>Total (Sandbox)</dt>
                  <dd className="tabular-nums">{formatInr(subtotal)}</dd>
                </div>
              </dl>

              <div className="mt-4 rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-subtle)] p-3 text-xs text-[var(--sk-text-secondary)]">
                <ShieldCheck className="mb-1 inline h-4 w-4 text-[var(--sk-trust)]" /> Sandbox payment
                simulation only. Post-delivery 48-hour inspection window applies.
              </div>

              <Button type="submit" fullWidth size="lg" className="mt-5" loading={placing}>
                Confirm Demo Order
              </Button>
            </div>
          </div>
        </form>
      )}
    </BuyerLayout>
  );
}
