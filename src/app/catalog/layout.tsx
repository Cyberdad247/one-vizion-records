import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Catalog · ONE VIZION RECORDS' };

export default function Layout({ children }: { children: React.ReactNode }) {
    return children;
}
