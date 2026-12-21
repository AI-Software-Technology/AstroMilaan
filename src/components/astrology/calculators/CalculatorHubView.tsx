import React from 'react';
import { getCalculatorMetaBySlug } from '../../../data/calculators';
import { CalculatorPageLayout } from './CalculatorPageLayout';
import { useClientCalculatorPanel } from './ClientCalculatorsPanel';
import { useVedicCalculatorPanel } from './VedicCalculatorsPanel';

interface CalculatorHubViewProps {
  slug: string;
}

export const CalculatorHubView: React.FC<CalculatorHubViewProps> = ({ slug }) => {
  const meta = getCalculatorMetaBySlug(slug);
  const clientPanel = useClientCalculatorPanel(slug);
  const vedicPanel = useVedicCalculatorPanel(slug);

  if (!meta) {
    return null;
  }

  const activePanel = clientPanel ?? vedicPanel;
  if (!activePanel) {
    return null;
  }

  return (
    <CalculatorPageLayout
      meta={meta}
      formSlot={activePanel.formSlot}
      resultSlot={activePanel.resultSlot}
    />
  );
};
