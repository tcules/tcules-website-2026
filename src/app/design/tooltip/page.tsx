import { Button, Cluster, Icon, Layout, Section, Tooltip } from '@/components';

import { Specimen } from '../_specimen/Specimen';

/**
 * Tooltip specimen — the name of an icon-only control on the four surfaces. Rest the pointer on a
 * control, or Tab to it; a touch screen never shows one.
 */
export default function TooltipSpecimen() {
  return (
    <>
      <Section>
        <Layout rowGap="block">
          <h1>Tooltip</h1>
          <p>
            An icon-only control says its name while the pointer rests on it or the keyboard is on it.
            The same words are its accessible name.
          </p>
        </Layout>
      </Section>
      {(['paper', 'tint', 'ink', 'blue'] as const).map((surface) => (
        <Section key={surface} surface={surface}>
          <Specimen title={`surface · ${surface}`} note="Point at each, then Tab through them.">
            <Cluster colGap="tight">
              <Tooltip label="Replace link">
                <Button type="button" iconOnly emphasis="ghost" tone="neutral" aria-label="Replace link" icon={<Icon name="pen" />} />
              </Tooltip>
              <Tooltip label="Remove link">
                <Button type="button" iconOnly emphasis="ghost" tone="destructive" aria-label="Remove link" icon={<Icon name="trash-bin-trash" />} />
              </Tooltip>
            </Cluster>
          </Specimen>
        </Section>
      ))}
    </>
  );
}
