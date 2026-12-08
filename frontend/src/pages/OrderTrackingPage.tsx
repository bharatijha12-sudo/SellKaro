import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Clock, ShieldCheck, AlertTriangle } from 'lucide-react';
import { BuyerLayout } from '../layouts/BuyerLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { ErrorState } from '../components/feedback/ErrorState';
import { TrustNoticeBanner } from '../features/trust/TrustNoticeBanner';
import { useAppContext } from '../app/providers';
import { formatDateTime, formatInr } from '../lib/formatters';
import { orderService } from '../services/orderService';
import { Order } from '../types/order';

export function OrderTrackingPage() {
  const { id } = useParams<{ id: string }>();
  const { pushToast } = useAppContext();
  const [order, setOrder] = useState<Order | null>(null);
  const [otpInput, setOtpInput] = useState('');
  const [otpError, setOtpError] = useState('');

  useEffect(() => {
    if (!id) return;
    void orderService.getOrderById(id).then((res) => setOrder(res ?? null));
  }, [id]);

  if (!order) {
    return (
      <BuyerLayout>
        <ErrorState
          title="Order not found"
          description="This order reference is not present in demo records."
        />
      </BuyerLayout>
    );
  }

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await orderService.confirmDeliveryOtpDemo(order.orderId, otpInput);
    if (!res.ok) {
      setOtpError(res.message);
      return;
    }
    setOtpError('');
    if (res.order) setOrder(res.order);
    pushToast({ tone: 'trust', title: res.message });
  };

  return (
    <BuyerLayout>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-mono text-xs text-[var(--sk-text-muted)]">
                  {order.orderId}
                </span>
                <h1 className="mt-1 font-display text-2xl font-bold">{order.listingTitle}</h1>
              </div>
              <Badge tone={order.status === 'Completed' ? 'trust' : 'brand'}>
                {order.status}
              </Badge>
            </div>

            <div className="mt-6 space-y-4">
              {order.milestones.map((m) => (
                <div
                  key={m.id}
                  className="flex items-start gap-3 rounded-[var(--sk-radius-md)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-canvas)] p-3.5"
                >
                  {m.completed ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sk-trust)]" />
                  ) : (
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sk-text-muted)]" />
                  )}
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold">{m.title}</p>
                      <span className="text-xs text-[var(--sk-text-muted)]">{m.timestamp}</span>
                    </div>
                    <p className="mt-0.5 font-mono text-[11px] text-[var(--sk-text-secondary)]">
                      {m.registryEvent}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <TrustNoticeBanner
            kind="trust"
            customText={`Post-delivery 48-hour inspection window ends ${formatDateTime(
              order.inspectionWindowEndsAt
            )}. If the item or service deliverable materially differs from the listing/report, raise an evidence-backed dispute.`}
          />
        </div>

        <div className="space-y-5 lg:col-span-4">
          <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card">
            <h2 className="font-display text-base font-semibold">Order Summary</h2>
            <p className="mt-2 font-display text-2xl font-bold tabular-nums">
              {formatInr(order.amountInr)}
            </p>
            <p className="mt-1 text-xs text-[var(--sk-text-secondary)]">
              Seller/Freelancer: {order.sellerName}
            </p>
            {order.reportId && (
              <Link
                to={`/reports/${order.reportId}`}
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--sk-text-brand)] hover:underline"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-[var(--sk-trust)]" />
                Inspect Condition Report ({order.reportId})
              </Link>
            )}
          </div>

          {!order.deliveryConfirmedDemo && (
            <form
              onSubmit={handleOtpSubmit}
              className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card space-y-4"
            >
              <Badge tone="neutral">DEMO HANDOVER OTP</Badge>
              <h2 className="font-display text-base font-semibold">
                {order.kind === 'product'
                  ? 'Confirm Delivery Handover'
                  : 'Approve Service Milestone'}
              </h2>
              <Input
                label={
                  order.deliveryOtpDemo
                    ? `Delivery OTP (Demo code: ${order.deliveryOtpDemo})`
                    : 'Milestone Sign-off Code (Demo: 4829)'
                }
                value={otpInput}
                onChange={(e) => setOtpInput(e.target.value)}
                error={otpError}
                placeholder="Enter 4-digit OTP"
              />
              <Button type="submit" fullWidth>
                Confirm Handover (Demo)
              </Button>
            </form>
          )}

          <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-5 shadow-card">
            <h3 className="font-display text-sm font-semibold">Issue with delivery or scope?</h3>
            <p className="mt-1 text-xs text-[var(--sk-text-secondary)]">
              Submit photos or deliverable mismatch evidence for human reviewer assessment.
            </p>
            <Link to={`/disputes?orderId=${order.orderId}`} className="mt-3 inline-block">
              <Button variant="danger" size="sm">
                <AlertTriangle className="h-3.5 w-3.5" /> Raise Dispute
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </BuyerLayout>
  );
}
