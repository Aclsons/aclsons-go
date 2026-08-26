import { api } from '@/api/client'

export type UploadSubdir = 'products' | 'categories' | 'hero-images' | 'videos/hero' | 'avatars'

export async function uploadFile(file: File, subdir: UploadSubdir): Promise<string> {
  const form = new FormData()
  form.append('file', file)
  form.append('subdir', subdir)
  const res = await api.postForm<{ url: string }>('/uploads', form)
  return res.url
}

export function deleteUpload(url: string) {
  return api.del<{ success: boolean }>('/uploads', { url })
}
