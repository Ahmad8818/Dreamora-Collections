import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, FolderTree, Package } from 'lucide-react';
import { useAuth } from '@/features/auth/AuthContext';
import { useCategories } from '@/hooks/useCategoriesApi';
import { useProducts } from '@/hooks/useProductsApi';
import { PageHeader } from '@/components/common/PageHeader';
import { Card } from '@/components/common/Card';
import { Spinner } from '@/components/common/Spinner';

/**
 * Admin landing page. Deliberately minimal and HONEST: it shows only real
 * counts pulled from the catalog list endpoints that already exist (categories
 * and products) plus quick links into those modules. Order/revenue/customer
 * metrics are intentionally absent — those collections and their aggregation
 * queries arrive in later phases (CLAUDE.md §10), and fabricating numbers here
 * would violate the no-mock-data rule (§1).
 */
export function DashboardPage() {
  const { user } = useAuth();
  const categories = useCategories();
  // pageSize 1 keeps the payload tiny — we only read the server's totalItems.
  const products = useProducts({ page: 1, pageSize: 1 });

  const firstName = user?.fullName.trim().split(/\s+/)[0] ?? 'there';

  const categoryValue = categories.isLoading
    ? null
    : categories.isError
      ? '—'
      : (categories.data?.length ?? 0);
  const productValue = products.isLoading
    ? null
    : products.isError
      ? '—'
      : (products.data?.totalItems ?? 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${firstName}`}
        description="Manage your catalogue from here. More modules unlock in the coming phases."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard
          to="/categories"
          icon={<FolderTree className="h-5 w-5" aria-hidden="true" />}
          label="Categories"
          value={categoryValue}
          hint="Organise products into browsable collections."
        />
        <StatCard
          to="/products"
          icon={<Package className="h-5 w-5" aria-hidden="true" />}
          label="Products"
          value={productValue}
          hint="The sellable catalogue, each with its own variants."
        />
      </div>

      <Card className="p-6">
        <h2 className="font-display text-lg text-navy">Quick actions</h2>
        <div className="mt-4 flex flex-wrap gap-3">
          <QuickLink to="/products/new" label="Add a product" />
          <QuickLink to="/categories" label="Manage categories" />
          <QuickLink to="/products" label="View all products" />
        </div>
        <p className="mt-6 text-xs text-charcoal/50">
          Orders, payments and customer insights will appear here as those modules are built.
        </p>
      </Card>
    </div>
  );
}

interface StatCardProps {
  to: string;
  icon: ReactNode;
  label: string;
  value: number | string | null;
  hint: string;
}

function StatCard({ to, icon, label, value, hint }: StatCardProps) {
  return (
    <Link
      to={to}
      className="group block rounded-lg border border-beige bg-white p-5 shadow-sm transition-colors hover:border-gold/60"
    >
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 text-sm font-medium text-charcoal/70">
          <span className="flex h-9 w-9 items-center justify-center rounded-md bg-navy/5 text-navy">
            {icon}
          </span>
          {label}
        </span>
        <ArrowRight
          className="h-4 w-4 text-charcoal/30 transition-colors group-hover:text-gold"
          aria-hidden="true"
        />
      </div>
      <div className="mt-4 font-display text-3xl text-navy">
        {value === null ? <Spinner className="h-5 w-5" /> : value}
      </div>
      <p className="mt-1 text-xs text-charcoal/50">{hint}</p>
    </Link>
  );
}

function QuickLink({ to, label }: { to: string; label: string }) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-1.5 rounded-md border border-beige px-3 py-2 text-sm text-navy transition-colors hover:border-gold/60 hover:text-gold"
    >
      {label}
      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
    </Link>
  );
}
