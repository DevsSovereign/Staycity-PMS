import { requestForm } from "./client";

export type UploadedFile = {
  url: string;
  filename: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
};

export const UPLOAD_LIMITS = {
  maxFiles: 10,
  maxBytes: 5 * 1024 * 1024,
  accept: "image/*,application/pdf",
};

export async function uploadPropertyAssets(propertyId: string, files: File[]) {
  const form = new FormData();
  for (const file of files) form.append("files", file);
  const result = await requestForm<{ files: UploadedFile[] }>("/api/upload", {
    propertyId,
    form,
  });
  return result.files;
}
