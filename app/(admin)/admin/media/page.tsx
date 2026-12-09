'use client';
import { MediaLibrary } from '@/components/admin/MediaLibrary';
import { PageHead } from '@/components/admin/ui';
export default function MediaPage() { return <div className="a-page"><PageHead title="Media" sub="Images are stored on Cloudinary, which resizes them for each reader’s screen. Files can be up to 10 MB." /><MediaLibrary mode="page" /></div>; }
