import type { Metadata } from 'next';
import { AlgorithmExplorer } from '@/components/algorithm';

export const metadata: Metadata = { title: 'Algorithm' };

export default function Page() {
  return <AlgorithmExplorer />;
}
