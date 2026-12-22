'use client';

import { useState } from 'react';

import { Button, Cluster, Layout, Section } from '@/components';
import { BottomSheet, EnquiryForm, type EnquiryFormProps } from '@/patterns';
import { ENDPOINTS, ROUTES } from '@/lib/routes';

/**
 * BottomSheet specimen: a full-height sheet below 768, a popup from there, in two halves from 1024 when
 * `wide`. Open each arrangement and try Escape, Back, a press on the dimmed page and, on a phone, a swipe
 * down on the strip. Its form posts to the design endpoint, so nothing is sent, and it is never
 * remembered as a send.
 */

const FORM: EnquiryFormProps = {
  variant: 'enquiry',
  action: `${ENDPOINTS.enquiryDesign}?outcome=success`,
  urlLabel: 'Product website',
  fieldScale: 'md',
  submit: 'inline',
  submitLabel: 'Book a free product review',
  dress: {
    kind: 'card',
    name: true,
    emailLabel: 'Work email',
    reply: 'We reply within one business day to set a time.',
  },
  context: {
    originRoute: ROUTES.designEnquiryForm,
    placement: 'sheet',
    family: 'design',
    serviceOrAudit: '',
    referrer: '',
    campaign: '',
  },
};

type Showing = 'form' | 'sent' | 'text' | null;

export default function BottomSheetSpecimen() {
  const [showing, setShowing] = useState<Showing>(null);
  const [busy, setBusy] = useState(false);
  const close = () => setShowing(null);
  return (
    <Section>
      <Layout rowGap="block">
        <h1>BottomSheet</h1>
        <p>
          The phone&rsquo;s enquiry sheet (F.5). Open one, then close it by Escape, a press on
          the dimmed page or a swipe down on the grab mark. Narrow the window below 768 to see
          it as a phone does.
        </p>
        <Cluster colGap="block" rowGap="text">
          <Button
            type="button"
            emphasis="solid"
            tone="primary"
            size="md"
            onClick={() => setShowing('form')}
          >
            The enquiry form
          </Button>
          <Button
            type="button"
            emphasis="outline"
            tone="primary"
            size="md"
            onClick={() => setShowing('sent')}
          >
            Its sent view
          </Button>
          <Button
            type="button"
            emphasis="outline"
            tone="primary"
            size="md"
            onClick={() => setShowing('text')}
          >
            Plain content
          </Button>
        </Cluster>
      </Layout>
      <BottomSheet
        open={showing !== null}
        onClose={close}
        label="Send an enquiry"
        busy={busy}
        flush={showing !== 'text'}
        wide={showing !== 'text'}
      >
        {showing === 'form' || showing === 'sent' ? (
          <EnquiryForm
            key={showing}
            {...FORM}
            inSheet
            showSent={showing === 'sent'}
            onDone={close}
            onSendingChange={setBusy}
          />
        ) : showing === 'text' ? (
          <Layout rowGap="text">
            <h2>A sheet holds anything</h2>
            <p>
              On a phone it is the screen&rsquo;s height; from 768 it takes the height of what it
              holds, up to most of the screen. Content taller than that scrolls inside it.
            </p>
            <Button
              type="button"
              emphasis="solid"
              tone="primary"
              size="md"
              block="until-md"
              onClick={close}
            >
              Done
            </Button>
          </Layout>
        ) : null}
      </BottomSheet>
    </Section>
  );
}
