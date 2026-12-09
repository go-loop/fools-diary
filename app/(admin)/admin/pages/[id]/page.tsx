'use client';
import { useParams } from 'next/navigation';
import { EditorScreen } from '@/components/editor/EditorScreen';

export default function Edit() {
  const { id } = useParams<{ id: string }>();
  return <EditorScreen key={id} id={id} type="page" />;
}
