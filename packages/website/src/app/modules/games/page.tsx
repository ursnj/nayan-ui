import { ReferencePage } from '@/components/reference/ReferencePage';
import { moduleReferences } from '@/services/ui/module-reference';
import { referenceEntryMetadata } from '@/services/ui/reference-entry';

const entry = moduleReferences.find(({ slug }) => slug === 'games')!;

export const metadata = referenceEntryMetadata(entry);

export default function GameRuntimeReferencePage() {
  return <ReferencePage entry={entry} />;
}
