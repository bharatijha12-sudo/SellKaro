import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { BuyerLayout } from '../layouts/BuyerLayout';
import { ProductCard } from '../components/ui/ProductCard';
import { ServiceCard } from '../components/ui/ServiceCard';
import { EmptyState } from '../components/feedback/EmptyState';
import { Button } from '../components/ui/Button';
import { useAppContext } from '../app/providers';
import { listingService } from '../services/listingService';
import { MarketplaceListing } from '../types/product';

export function WishlistPage() {
  const { wishlistIds } = useAppContext();
  const [items, setItems] = useState<MarketplaceListing[]>([]);

  useEffect(() => {
    void listingService.getAllListings().then((all) => {
      setItems(all.filter((i) => wishlistIds.includes(i.id)));
    });
  }, [wishlistIds]);

  return (
    <BuyerLayout>
      <div className="mb-6 flex items-center justify-between border-b border-[var(--sk-border-subtle)] pb-4">
        <div>
          <h1 className="flex items-center gap-2 font-display text-2xl font-bold">
            <Heart className="h-5 w-5 text-[var(--sk-danger)]" /> Saved Wishlist ({items.length})
          </h1>
          <p className="mt-1 text-xs text-[var(--sk-text-secondary)]">
            Compare verified devices and condition reports before proceeding to checkout.
          </p>
        </div>
        <Link to="/search?kind=product">
          <Button size="sm" variant="secondary">
            Browse More
          </Button>
        </Link>
      </div>

      {items.length === 0 ? (
        <EmptyState
          title="No saved devices yet"
          description="Tap the heart icon on any smartphone, laptop, camera, or monitor to save it here."
          action={
            <Link to="/search?kind=product">
              <Button>Explore Electronics</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) =>
            item.kind === 'product' ? (
              <ProductCard key={item.id} product={item} />
            ) : (
              <ServiceCard key={item.id} service={item} />
            )
          )}
        </div>
      )}
    </BuyerLayout>
  );
}
