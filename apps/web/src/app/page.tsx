import type { Metadata } from 'next';
import { Explorer } from '@/components/explorer';

export const metadata: Metadata = { title: 'Map Explorer' };

export default function Page() {
  return <Explorer />;
}
