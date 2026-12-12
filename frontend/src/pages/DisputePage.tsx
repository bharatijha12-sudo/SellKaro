import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertTriangle, ShieldCheck, UploadCloud } from 'lucide-react';
import { BuyerLayout } from '../layouts/BuyerLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input, Select, TextArea } from '../components/ui/Input';
import { TrustNoticeBanner } from '../features/trust/TrustNoticeBanner';
import { useAppContext } from '../app/providers';
import { formatDateTime, formatShortHash } from '../lib/formatters';
import { listingService } from '../services/listingService';
import { orderService } from '../services/orderService';
import { DisputeRecord, Order } from '../types/order';

export function DisputePage() {
  const [searchParams] = useSearchParams();
  const { user, pushToast } = useAppContext();

  const [orders, setOrders] = useState<Order[]>([]);
  const [disputes, setDisputes] = useState<DisputeRecord[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState(searchParams.get('orderId') ?? 'SK-ORD-4401');
  const [reason, setReason] = useState('Condition mismatch vs. report');
  const [explanation, setExplanation] = useState('');
  const [evidenceNote, setEvidenceNote] = useState('unboxing-photo-01.jpg (Demo)');
  const [uploadedEvidenceUrls, setUploadedEvidenceUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    void orderService.getOrders().then(setOrders);
    void orderService.getDisputes().then(setDisputes);
  }, []);

  const handleEvidenceUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setUploading(true);
    try {
      const uploaded = await listingService.uploadEvidenceFiles(files.slice(0, 4));
      setUploadedEvidenceUrls((prev) => [...prev, ...uploaded.map((u) => u.url)]);
      pushToast({ tone: 'trust', title: `${uploaded.length} dispute evidence photo(s) uploaded` });
    } catch (error: any) {
      pushToast({ tone: 'warn', title: 'Upload fallback', description: error?.message });
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (explanation.trim().length < 15) {
      setErr('Provide at least 15 characters describing the material mismatch.');
      return;
    }
    setErr('');
    const targetOrder = orders.find((o) => o.orderId === selectedOrderId) ?? orders[0];
    const items =
      uploadedEvidenceUrls.length > 0
        ? uploadedEvidenceUrls
        : [evidenceNote || 'evidence-upload.jpg (Demo)'];

    const record: DisputeRecord = {
      disputeId: `SK-DSP-${Math.floor(400 + Math.random() * 500)}`,
      orderId: targetOrder?.orderId ?? selectedOrderId,
      listingId: targetOrder?.listingId ?? 'SK-P-1042',
      listingTitle: targetOrder?.listingTitle ?? 'Disputed Order Item',
      reportId: targetOrder?.reportId ?? null,
      openedBy: `${user?.name ?? 'Buyer'} (${user?.handle ?? '@demo'})`,
      reason,
      explanation,
      evidenceItems: items,
      status: 'Open — Awaiting Reviewer',
      reviewerNote: 'Queued for human review. AI and blockchain do not auto-decide disputes.',
      disputeHash: `0x${Math.random().toString(16).slice(2, 18)}demo`,
      registry: 'DisputeRegistry',
      createdAt: new Date().toISOString(),
      isDemo: true,
    };
    await orderService.submitDispute(record);
    setDisputes(await orderService.getDisputes());
    setExplanation('');
    setUploadedEvidenceUrls([]);
    pushToast({
      tone: 'trust',
      title: `Dispute ${record.disputeId} opened`,
      description: 'Assigned to human reviewer queue.',
    });
  };

  return (
    <BuyerLayout>
      <div className="mb-6">
        <Badge tone="warn">POST-DELIVERY PROTECTION · HUMAN REVIEW</Badge>
        <h1 className="mt-2 font-display text-2xl font-bold">Dispute Resolution Center</h1>
        <p className="mt-1 text-sm text-[var(--sk-text-secondary)]">
          Raise evidence-backed disputes for physical products or online service deliverables.
          Human reviewers assess both sides; DisputeRegistry preserves evidence hashes.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card space-y-4 lg:col-span-5 lg:self-start"
        >
          <h2 className="font-display text-lg font-semibold">Open Evidence-Backed Dispute</h2>

          <Select
            label="Order / Service Milestone"
            value={selectedOrderId}
            onChange={(e) => setSelectedOrderId(e.target.value)}
            options={
              orders.length > 0
                ? orders.map((o) => ({
                    label: `${o.orderId} — ${o.listingTitle.slice(0, 38)}`,
                    value: o.orderId,
                  }))
                : [{ label: 'SK-ORD-4401', value: 'SK-ORD-4401' }]
            }
          />

          <Select
            label="Reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            options={[
              { label: 'Condition mismatch vs. report', value: 'Condition mismatch vs. report' },
              { label: 'Missing accessories / parts', value: 'Missing accessories / parts' },
              { label: 'Service deliverable incomplete vs. milestone', value: 'Service deliverable incomplete vs. milestone' },
            ]}
          />

          <TextArea
            label="Detailed Explanation"
            value={explanation}
            onChange={(e) => setExplanation(e.target.value)}
            placeholder="Describe how the delivered item or service milestone differs from the report/scope..."
            error={err}
          />

          <label className="flex cursor-pointer flex-col items-center justify-center rounded-[var(--sk-radius-lg)] border border-dashed border-[var(--sk-border-strong)] bg-[var(--sk-bg-canvas)] px-4 py-4 text-center text-xs hover:bg-[var(--sk-bg-subtle)]">
            <UploadCloud className="h-5 w-5 text-[var(--sk-text-brand)]" />
            <span className="mt-1 font-semibold">
              {uploading ? 'Uploading dispute photos...' : 'Upload unboxing / evidence photos'}
            </span>
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => void handleEvidenceUpload(e)}
              className="hidden"
            />
          </label>

          <Input
            label="Supporting Evidence Reference"
            value={evidenceNote}
            onChange={(e) => setEvidenceNote(e.target.value)}
          />

          <Button type="submit" variant="danger" fullWidth>
            <AlertTriangle className="h-4 w-4" /> Submit Dispute for Human Review
          </Button>
        </form>

        <div className="space-y-4 lg:col-span-7">
          <TrustNoticeBanner
            kind="hash"
            customText="DisputeRegistry records dispute opening, evidence commitments, and human resolution references. Blockchain does not automatically decide fault or refunds."
          />

          {disputes.map((d) => (
            <article
              key={d.disputeId}
              className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-5 shadow-card"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs text-[var(--sk-text-muted)]">
                  {d.disputeId} · Order {d.orderId} · {formatDateTime(d.createdAt)}
                </span>
                <Badge tone={d.status.startsWith('Resolved') || d.status.startsWith('RESOLVED') ? 'trust' : 'warn'}>
                  {d.status}
                </Badge>
              </div>
              <h3 className="mt-2 font-display text-base font-semibold">{d.listingTitle}</h3>
              <p className="mt-1 text-xs font-medium text-[var(--sk-text-primary)]">{d.reason}</p>
              <p className="mt-1 text-xs text-[var(--sk-text-secondary)]">{d.explanation}</p>

              <div className="mt-3 rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-subtle)] p-3 text-xs">
                <p className="font-semibold text-[var(--sk-text-primary)]">
                  <ShieldCheck className="mr-1 inline h-3.5 w-3.5 text-[var(--sk-trust)]" />
                  Reviewer Status: {d.reviewerNote}
                </p>
                <p className="mt-1 font-mono text-[11px] text-[var(--sk-text-muted)]">
                  DisputeRegistry Hash: {formatShortHash(d.disputeHash)}
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </BuyerLayout>
  );
}
