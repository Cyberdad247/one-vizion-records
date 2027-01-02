import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site-url';

export default function sitemap(): MetadataRoute.Sitemap {
    return ['/', '/no-nicki', '/christmas26', '/artists', '/catalog', '/watch', '/members', '/about'].map(p => ({ url: `${SITE_URL}${p}` }));
}
