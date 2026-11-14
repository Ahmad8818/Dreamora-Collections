import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createCategorySchema } from '@dreamora/shared';
import type { Category, CreateCategoryInput } from '@dreamora/shared';
import { useCreateCategory, useUpdateCategory } from '@/hooks/useCategoriesApi';
import { normalizeApiError } from '@/lib/apiError';
import { FormField } from '@/components/common/FormField';
import { Input } from '@/components/common/Input';
import { Textarea } from '@/components/common/Textarea';
import { Button } from '@/components/common/Button';
import { ImageUploader } from '@/components/common/ImageUploader';

/**
 * Create/edit form for a category, rendered inside a Modal by CategoriesPage.
 * It validates with the shared `createCategorySchema` in both modes — an edit
 * always carries a name, so the create schema is a safe superset and avoids a
 * resolver type union. Blank optional fields (`slug`, `sortOrder`) are coerced
 * to `undefined` so they pass the shared schema and let the server derive them.
 * A 409 slug clash from the server is mapped back onto the slug field.
 */
interface CategoryFormProps {
  category?: Category;
  onDone: () => void;
  onCancel: () => void;
}

export function CategoryForm({ category, onDone, onCancel }: CategoryFormProps) {
  const isEdit = Boolean(category);
  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreateCategoryInput>({
    resolver: zodResolver(createCategorySchema),
    defaultValues: {
      name: category?.name ?? '',
      slug: category?.slug ?? undefined,
      description: category?.description ?? '',
      image: category?.image ?? undefined,
      isActive: category?.isActive ?? true,
      sortOrder: category?.sortOrder,
      seo: {
        title: category?.seo?.title ?? '',
        description: category?.seo?.description ?? '',
      },
    },
  });

  const image = watch('image');

  const onSubmit = handleSubmit(async (values) => {
    try {
      if (category) {
        await updateCategory.mutateAsync({ id: category.id, input: values });
      } else {
        await createCategory.mutateAsync(values);
      }
      onDone();
    } catch (error) {
      const { fieldErrors } = normalizeApiError(error);
      for (const [field, message] of Object.entries(fieldErrors)) {
        setError(field as keyof CreateCategoryInput, { message });
      }
      // The general message is already shown by the mutation hook's toast.
    }
  });

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <FormField label="Name" htmlFor="cat-name" error={errors.name?.message} required>
        <Input id="cat-name" invalid={Boolean(errors.name)} {...register('name')} />
      </FormField>

      <FormField
        label="Slug"
        htmlFor="cat-slug"
        error={errors.slug?.message}
        hint="Leave blank to auto-generate from the name."
      >
        <Input
          id="cat-slug"
          placeholder="auto from name"
          invalid={Boolean(errors.slug)}
          {...register('slug', {
            setValueAs: (v: string) => (typeof v === 'string' && v.trim() ? v.trim() : undefined),
          })}
        />
      </FormField>

      <FormField label="Description" htmlFor="cat-desc" error={errors.description?.message}>
        <Textarea
          id="cat-desc"
          rows={3}
          invalid={Boolean(errors.description)}
          {...register('description')}
        />
      </FormField>

      <FormField label="Image" error={errors.image?.message} hint="Optional. A single category image.">
        <ImageUploader
          folder="categories"
          max={1}
          value={image ? [image] : []}
          onChange={(urls) => setValue('image', urls[0], { shouldDirty: true })}
        />
      </FormField>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField
          label="Sort order"
          htmlFor="cat-sort"
          error={errors.sortOrder?.message}
          hint="Lower numbers show first."
        >
          <Input
            id="cat-sort"
            type="number"
            placeholder="Auto"
            invalid={Boolean(errors.sortOrder)}
            {...register('sortOrder', {
              setValueAs: (v: string) => (v === '' || v == null ? undefined : Number(v)),
            })}
          />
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

      <fieldset className="space-y-4 rounded-md border border-beige p-4">
        <legend className="px-1 text-xs font-medium uppercase tracking-wide text-charcoal/55">
          SEO (optional)
        </legend>
        <FormField label="SEO title" htmlFor="cat-seo-title" error={errors.seo?.title?.message}>
          <Input
            id="cat-seo-title"
            invalid={Boolean(errors.seo?.title)}
            {...register('seo.title')}
          />
        </FormField>
        <FormField
          label="SEO description"
          htmlFor="cat-seo-desc"
          error={errors.seo?.description?.message}
        >
          <Textarea
            id="cat-seo-desc"
            rows={2}
            invalid={Boolean(errors.seo?.description)}
            {...register('seo.description')}
          />
        </FormField>
      </fieldset>

      <div className="flex items-center justify-end gap-2 border-t border-beige pt-4">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" isLoading={isSubmitting}>
          {isEdit ? 'Save changes' : 'Create category'}
        </Button>
      </div>
    </form>
  );
}
