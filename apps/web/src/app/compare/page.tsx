import type { Metadata } from 'next';
import { Compare } from '@/components/compare';

export const metadata: Metadata = { title: 'Library Comparison' };

export default function Page() {
  return <Compare />;
}
