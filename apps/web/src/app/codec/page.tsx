import type { Metadata } from 'next';
import { Codec } from '@/components/codec';

export const metadata: Metadata = { title: 'Encoder & Decoder' };

export default function Page() {
  return <Codec />;
}
