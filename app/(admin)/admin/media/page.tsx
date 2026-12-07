'use client';
import { MediaLibrary } from '@/components/admin/MediaLibrary';
import { PageHead } from '@/components/admin/ui';
export default function MediaPage() { return <div className="a-page"><PageHead title="Media" sub="Images are stored in Firebase Storage and served through the image optimiser." /><MediaLibrary mode="page" /></div>; }
