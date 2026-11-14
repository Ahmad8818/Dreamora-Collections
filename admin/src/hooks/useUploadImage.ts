import { useMutation } from '@tanstack/react-query';
import { apiPost } from '../lib/http';

/**
 * Uploads a single image to the shared admin upload endpoint
 * (POST /api/admin/uploads/image, Multer field `image`) and returns the
 * Cloudinary secure URL. Entity CRUD is decoupled from binary upload: the
 * admin uploads first, then includes the returned `url` in the create/update
 * payload (CLAUDE.md §48). `folder` is validated server-side against the
 * allowlist, so this mirror of the union keeps callers honest at compile time.
 */
export type UploadFolder =
  | 'products'
  | 'categories'
  | 'variants'
  | 'hero'
  | 'payment'
  | 'reviews';

export interface UploadedImage {
  url: string;
  publicId: string;
}

export function useUploadImage() {
  return useMutation({
    mutationFn: async ({
      file,
      folder,
    }: {
      file: File;
      folder: UploadFolder;
    }): Promise<UploadedImage> => {
      const formData = new FormData();
      formData.append('image', file);
      formData.append('folder', folder);
      // Let axios set the multipart boundary itself — do not force Content-Type.
      return apiPost<UploadedImage>('/admin/uploads/image', formData);
    },
  });
}
