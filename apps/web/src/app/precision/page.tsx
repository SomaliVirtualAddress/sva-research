import type { Metadata } from 'next';
import { Precision } from '@/components/precision';

export const metadata: Metadata = { title: 'Precision Analysis' };

export default function Page() {
  return <Precision />;
}
