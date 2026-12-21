import Link from 'next/link';

import { Checkbox, Cluster, Layout, Section } from '@/components';
import { ROUTES } from '@/lib/routes';

import { Specimen } from '../_specimen/Specimen';

/**
 * Checkbox specimen — one control, its static states on four surfaces, with and without its line.
 *
 * Hover and focus have no props: hover is :hover (the box takes a pale ground and a firmer edge) and
 * focus is :focus-visible (the ring round the box). Point at one and Tab to one on each surface.
 */

const SURFACES = [
  {
    surface: 'paper',
    note: 'Box edge neutral-500 at 3.16:1, the floor for a control’s edge. Checked fills brandeis-500 under a white tick. Label neutral-800, line neutral-600 at 4.92:1.',
  },
  {
    surface: 'tint',
    note: 'The edge firms to neutral-600 (4.39:1) and the line to neutral-700 (7.27:1): neutral-600 text is under 4.5 on the tint.',
  },
  {
    surface: 'ink',
    note: 'The edge lifts to neutral-500 (5.41:1). Checked fills brandeis-300 (7.32:1) under an ink tick: the accent’s 500 is 2.77:1 on ink, under the 3:1 a box needs.',
  },
  {
    surface: 'blue',
    note: 'Edge brandeis-200 (3.78:1); checked reverses to a white box with a brandeis-600 tick. Line brandeis-100 at 4.91:1.',
  },
] as const;

const LINE = 'We’ll arrange an NDA first. Keep details private for now.';

function States({ surface }: { surface: string }) {
  return (
    <Layout columns={{ base: 1, md: 2 }} colGap="column" rowGap="block">
      <Checkbox name={`rest-${surface}`} description={LINE}>
        Need an NDA first?
      </Checkbox>
      <Checkbox name={`checked-${surface}`} description={LINE} defaultChecked>
        Need an NDA first?
      </Checkbox>
      <Checkbox name={`bare-${surface}`}>Send me the summary too</Checkbox>
      <Checkbox name={`bare-checked-${surface}`} defaultChecked>
        Send me the summary too
      </Checkbox>
      <Checkbox name={`disabled-${surface}`} description={LINE} disabled>
        Need an NDA first?
      </Checkbox>
      <Checkbox name={`disabled-checked-${surface}`} description={LINE} disabled defaultChecked>
        Need an NDA first?
      </Checkbox>
    </Layout>
  );
}

export default function CheckboxSpecimenPage() {
  return (
    <>
      <Section>
        <Layout rowGap="block">
          <h1>Checkbox</h1>
          <p>
            One yes-or-no question (owner, 21 Dec 2026): a real{' '}
            <code>&lt;input type=&quot;checkbox&quot;&gt;</code> drawn as a box beside its label.
            The box carries the state, an edge at rest and filled with a tick when checked; the
            label never changes and its line is always shown, so checking moves nothing. A set of
            answers is Chip, not this.
          </p>
          <Cluster colGap="block" rowGap="tight">
            <Link href={ROUTES.designEnquiryForm}>The NDA question, in EnquiryForm</Link>
            <Link href={ROUTES.designChip}>Chip, for a set of answers</Link>
          </Cluster>
        </Layout>
      </Section>

      <Section>
        <Layout rowGap="stack">
          <Specimen
            title="A long label and line, in a narrow column"
            note="The label wraps beside the box, the box stays on the first line, and the line starts under the label, not under the box."
          >
            <Layout columns={{ base: 1, md: 3 }} colGap="column" rowGap="block">
              <Checkbox
                name="long"
                description="We’ll send a mutual NDA from our standard template within one business day, or review yours if your legal team prefers to use its own."
              >
                I need a non-disclosure agreement in place before I share any product details
              </Checkbox>
            </Layout>
          </Specimen>
        </Layout>
      </Section>

      {SURFACES.map(({ surface, note }) => (
        <Section key={surface} surface={surface}>
          <Specimen title={`Surface · ${surface}`} note={note}>
            <States surface={surface} />
          </Specimen>
        </Section>
      ))}
    </>
  );
}
