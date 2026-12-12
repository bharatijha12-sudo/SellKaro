import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  BatteryCharging,
  FileCheck2,
  Heart,
  MapPin,
  QrCode,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
} from 'lucide-react';
import { Modal } from './Modal';
import { Badge } from './Badge';
import { Button } from './Button';
import { useAppContext } from '../../app/providers';
import { formatInr } from '../../lib/formatters';
import { ProductListing } from '../../types/product';

export function ProductQuickViewModal({
  product,
  onClose,
}: {
  product: ProductListing | null;
  onClose: () => void;
}) {
  const { wishlistIds, toggleWishlist, addToCart } = useAppContext();
  const navigate = useNavigate();

  if (!product) {
    return (
      <Modal open={false} onClose={onClose} title="Quick View">
        <div />
      </Modal>
    );
  }

  const wishlisted = wishlistIds.includes(product.id);

  const handleAdd = () => {
    addToCart({
      id: `cart-${product.id}`,
      kind: 'product',
      listingId: product.id,
      title: product.title,
      sellerId: product.sellerId,
      sellerName: product.sellerName,
      priceInr: product.priceInr,
      image: product.images[0],
      reportId: product.reportId,
    });
  };

  return (
    <Modal open={Boolean(product)} onClose={onClose} title="Quick View — Device & Evidence" maxWidthClass="max-w-2xl">
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-12">
        <div className="sm:col-span-5">
          <div className="overflow-hidden rounded-[var(--sk-radius-lg)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-subtle)]">
            <img
              src={product.images[0]}
              alt={product.title}
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <Badge tone="neutral">{product.category}</Badge>
            <Badge tone="brand">{product.condition}</Badge>
            <Badge tone={product.reportStatus === 'Active' ? 'trust' : 'warn'}>
              {product.reportStatus === 'Active' ? 'Report Ready' : product.reportStatus}
            </Badge>
          </div>
        </div>

        <div className="space-y-3 sm:col-span-7">
          <div>
            <h4 className="font-display text-lg font-bold text-[var(--sk-text-primary)]">
              {product.title}
            </h4>
            <p className="mt-0.5 text-xs text-[var(--sk-text-secondary)]">{product.variant}</p>
          </div>

          <div className="flex items-baseline justify-between border-y border-[var(--sk-border-subtle)] py-2.5">
            <span className="font-display text-2xl font-extrabold tabular-nums text-[var(--sk-text-primary)]">
              {formatInr(product.priceInr)}
            </span>
            <span className="inline-flex items-center gap-1 text-xs text-[var(--sk-text-muted)]">
              <MapPin className="h-3.5 w-3.5" /> {product.location}
            </span>
          </div>

          <div className="space-y-1.5 text-xs">
            <p className="flex items-center gap-1.5 text-[var(--sk-text-secondary)]">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--sk-trust)]" />
              Seller: <span className="font-semibold text-[var(--sk-text-primary)]">{product.sellerName}</span> ({product.sellerCredentialStatus})
            </p>
            {product.batteryHealth && (
              <p className="flex items-center gap-1.5 text-[var(--sk-text-secondary)]">
                <BatteryCharging className="h-3.5 w-3.5 text-[var(--sk-trust)]" />
                Battery: {product.batteryHealth}
              </p>
            )}
            <p className="flex items-start gap-1.5 text-[var(--sk-text-secondary)]">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--sk-warn)]" />
              <span>Disclosed: {product.knownDefects[0]}</span>
            </p>
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            <Button
              size="sm"
              onClick={() => {
                handleAdd();
                onClose();
                navigate('/checkout');
              }}
            >
              <ShoppingBag className="h-3.5 w-3.5" /> Buy Now
            </Button>
            <Button size="sm" variant="secondary" onClick={handleAdd}>
              <ShoppingCart className="h-3.5 w-3.5" /> Add to Cart
            </Button>
            <Button
              size="sm"
              variant="secondary"
              aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
              onClick={() => toggleWishlist(product.id)}
            >
              <Heart className={`h-3.5 w-3.5 ${wishlisted ? 'fill-[var(--sk-danger)] text-[var(--sk-danger)]' : ''}`} />
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-[var(--sk-border-subtle)] pt-3 text-xs">
            <Link
              to={`/products/${product.id}`}
              onClick={onClose}
              className="font-semibold text-[var(--sk-text-brand)] hover:underline"
            >
              View Full Product Details →
            </Link>
            {product.reportId && (
              <>
                <Link
                  to={`/reports/${product.reportId}`}
                  onClick={onClose}
                  className="inline-flex items-center gap-1 font-semibold text-[var(--sk-trust)] hover:underline"
                >
                  <FileCheck2 className="h-3.5 w-3.5" /> Condition Report
                </Link>
                <Link
                  to={`/verify/${product.reportId}`}
                  onClick={onClose}
                  className="inline-flex items-center gap-1 font-semibold text-[var(--sk-text-secondary)] hover:underline"
                >
                  <QrCode className="h-3.5 w-3.5" /> Verify Hash
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}
