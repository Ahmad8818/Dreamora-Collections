import { useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft } from 'lucide-react';
import { createProductSchema } from '@dreamora/shared';
import type { CreateProductInput } from '@dreamora/shared';
import { useCreateProduct, useProduct, useUpdateProduct } from '@/hooks/useProductsApi';
import { useCategories } from '@/hooks/useCategoriesApi';
import { normalizeApiError } from '@/lib/apiError';
import { PageHeader } from '@/components/common/PageHeader';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { Textarea } from '@/components/common/Textarea';
import { Select } from '@/components/common/Select';
import { FormField } from '@/components/common/FormField';
import { TagInput } from '@/components/common/TagInput';
import { ImageUploader } from '@/components/common/ImageUploader';
import { Spinner } from '@/components/common/Spinner';
import { VariantGroupsEditor } from './VariantGroupsEditor';
import { VariantsPanel } from './VariantsPanel';

/**
 * Create/edit form for a product. Validated with the shared
 * `createProductSchema` in both modes — an edit always carries the required
 * name+category, so the create schema is a safe superset and avoids a resolver
 * type union. On create we redirect to the edit URL so variants (which need a
 * persisted product id) can be added next. The variant groups defined here are
 * what the variant editor's dynamic attribute selects read from.
 */
const EMPTY_PRODUCT: CreateProductInput = {
  name: '',
  slug: undefined,
  category: '',
  shortDescription: '',
  description: '',
  fabric: '',
  whatsIncluded: [],
  careInstructions: '',
  images: [],
  tags: [],
  variantGroups: [],
  isActive: true,
  seo: { title: '', description: '', ogImage: undefined },
};

export function ProductEditPage() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const { data: product, isLoading, isError } = useProduct(id);
  const { data: categories } = useCategories();
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateProductInput>({
    resolver: zodResolver(createProductSchema),
    defaultValues: EMPTY_PRODUCT,
  });

  // Populate the form once the product loads (edit mode only).
  useEffect(() => {
    if (!product) return;
    reset({
      name: product.name,
      slug: product.slug,
      category: typeof product.category === 'string' ? product.category : product.category.id,
      shortDescription: product.shortDescription ?? '',
      description: product.description ?? '',
      fabric: product.fabric ?? '',
      whatsIncluded: product.whatsIncluded ?? [],
      careInstructions: product.careInstructions ?? '',
      images: product.images ?? [],
      tags: product.tags ?? [],
      variantGroups: product.variantGroups ?? [],
      isActive: product.isActive,
      seo: {
        title: product.seo?.title ?? '',
        description: product.seo?.description ?? '',
        ogImage: product.seo?.ogImage ?? undefined,
      },
    });
  }, [product, reset]);

  const images = watch('images') ?? [];
  const tags = watch('tags') ?? [];
  const whatsIncluded = watch('whatsIncluded') ?? [];
  const variantGroups = watch('variantGroups') ?? [];
  const ogImage = watch('seo.ogImage');

  const onSubmit = handleSubmit(async (values) => {
    try {
      if (id) {
        await updateProduct.mutateAsync({ id, input: values });
      } else {
        const created = await createProduct.mutateAsync(values);
        navigate(`/products/${created.id}`, { replace: true });
      }
    } catch (error) {
      const { fieldErrors } = normalizeApiError(error);
      for (const [field, message] of Object.entries(fieldErrors)) {
        setError(field as keyof CreateProductInput, { message });
      }
      // The general message is already shown by the mutation hook's toast.
    }
  });

  if (isEdit && isLoading) {
    return (
      <div className="flex items-center justify-center gap-3 py-24 text-sm text-charcoal/60">
        <Spinner /> Loading product…
      </div>
    );
  }

  if (isEdit && isError) {
    return (
      <div className="space-y-4">
        <BackLink />
        <Card className="p-8 text-center text-sm text-red-600">
          Could not load this product. It may have been deleted.
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={isEdit ? 'Edit product' : 'New product'}
        description={isEdit ? product?.name : 'Add a product to the catalogue.'}
        actions={<BackLink />}
      />

      <form onSubmit={onSubmit} className="space-y-6" noValidate>
        <Card className="space-y-4 p-6">
          <FormField label="Name" htmlFor="p-name" error={errors.name?.message} required>
            <Input id="p-name" invalid={Boolean(errors.name)} {...register('name')} />
          </FormField>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              label="Slug"
              htmlFor="p-slug"
              error={errors.slug?.message}
              hint="Leave blank to auto-generate. Changing it alters the product URL."
            >
              <Input
                id="p-slug"
                placeholder="auto from name"
                invalid={Boolean(errors.slug)}
                {...register('slug', {
                  setValueAs: (v: string) =>
                    typeof v === 'string' && v.trim() ? v.trim() : undefined,
                })}
              />
            </FormField>
            <FormField label="Category" htmlFor="p-category" error={errors.category?.message} required>
              <Select id="p-category" invalid={Boolean(errors.category)} {...register('category')}>
                <option value="">Select a category…</option>
                {(categories ?? []).map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.name}
                  </option>
                ))}
              </Select>
            </FormField>
          </div>

          <FormField
            label="Short description"
            htmlFor="p-short"
            error={errors.shortDescription?.message}
            hint="A one-line summary shown on product cards."
          >
            <Textarea
              id="p-short"
              rows={2}
              invalid={Boolean(errors.shortDescription)}
              {...register('shortDescription')}
            />
          </FormField>

          <FormField label="Description" htmlFor="p-desc" error={errors.description?.message}>
            <Textarea
              id="p-desc"
              rows={5}
              invalid={Boolean(errors.description)}
              {...register('description')}
            />
          </FormField>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Fabric" htmlFor="p-fabric" error={errors.fabric?.message}>
              <Input id="p-fabric" invalid={Boolean(errors.fabric)} {...register('fabric')} />
            </FormField>
            <FormField label="Visibility">
              <label className="flex items-center gap-2 pt-2 text-sm text-charcoal">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-beige text-navy focus:ring-2 focus:ring-gold/60"
                  {...register('isActive')}
                />
                Active (visible in store)
              </label>
            </FormField>
          </div>

          <FormField
            label="What's included"
            error={errors.whatsIncluded?.message}
            hint="e.g. 1 double bedsheet, 2 pillow covers."
          >
            <TagInput
              value={whatsIncluded}
              maxTags={30}
              placeholder="Add an item, press Enter"
              onChange={(next) => setValue('whatsIncluded', next, { shouldDirty: true })}
            />
          </FormField>

          <FormField label="Care instructions" htmlFor="p-care" error={errors.careInstructions?.message}>
            <Textarea
              id="p-care"
              rows={2}
              invalid={Boolean(errors.careInstructions)}
              {...register('careInstructions')}
            />
          </FormField>

          <FormField label="Tags" error={errors.tags?.message} hint="Used for search and filtering.">
            <TagInput
              value={tags}
              maxTags={30}
              placeholder="Add a tag, press Enter"
              onChange={(next) => setValue('tags', next, { shouldDirty: true })}
            />
          </FormField>
        </Card>

        <Card className="space-y-3 p-6">
          <div>
            <h2 className="font-display text-lg text-navy">Images</h2>
            <p className="text-sm text-charcoal/55">
              Up to 12 images. The first is used as the primary card image.
            </p>
          </div>
          <ImageUploader
            folder="products"
            max={12}
            value={images}
            onChange={(next) => setValue('images', next, { shouldDirty: true })}
          />
        </Card>

        <Card className="space-y-3 p-6">
          <div>
            <h2 className="font-display text-lg text-navy">Variant groups</h2>
            <p className="text-sm text-charcoal/55">
              Define how this product varies (e.g. Size, Color). Sellable variants are built from
              these after saving.
            </p>
          </div>
          {errors.variantGroups?.message ? (
            <p className="text-sm text-red-600">{errors.variantGroups.message}</p>
          ) : null}
          <VariantGroupsEditor
            value={variantGroups}
            onChange={(next) => setValue('variantGroups', next, { shouldDirty: true })}
          />
        </Card>

        <Card className="space-y-4 p-6">
          <h2 className="font-display text-lg text-navy">SEO</h2>
          <FormField label="SEO title" htmlFor="p-seo-title" error={errors.seo?.title?.message}>
            <Input
              id="p-seo-title"
              invalid={Boolean(errors.seo?.title)}
              {...register('seo.title')}
            />
          </FormField>
          <FormField
            label="SEO description"
            htmlFor="p-seo-desc"
            error={errors.seo?.description?.message}
          >
            <Textarea
              id="p-seo-desc"
              rows={2}
              invalid={Boolean(errors.seo?.description)}
              {...register('seo.description')}
            />
          </FormField>
          <FormField label="Social share image" error={errors.seo?.ogImage?.message}>
            <ImageUploader
              folder="products"
              max={1}
              value={ogImage ? [ogImage] : []}
              onChange={(next) => setValue('seo.ogImage', next[0], { shouldDirty: true })}
            />
          </FormField>
        </Card>

        <div className="flex items-center justify-end gap-2">
          <Button type="button" variant="ghost" onClick={() => navigate('/products')} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            {isEdit ? 'Save changes' : 'Create product'}
          </Button>
        </div>
      </form>

      {id && product ? (
        <VariantsPanel productId={id} variantGroups={product.variantGroups} />
      ) : null}
    </div>
  );
}

function BackLink() {
  return (
    <Link
      to="/products"
      className="inline-flex items-center gap-1.5 text-sm text-charcoal/70 transition-colors hover:text-navy"
    >
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      Back to products
    </Link>
  );
}
