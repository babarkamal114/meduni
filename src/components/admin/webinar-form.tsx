'use client';

import { DateTimeInput, type ISODateTimeString } from '@astryxdesign/core/DateTimeInput';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { Selector } from '@astryxdesign/core/Selector';
import { Switch } from '@astryxdesign/core/Switch';
import { TextArea } from '@astryxdesign/core/TextArea';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Button } from '@astryxdesign/core/Button';
import { saveWebinar } from '@/app/admin/webinars/actions';
import { formatLength, formatPrice } from '@/components/marketing/webinar-format';
import type { AdminWebinar } from '@/lib/data/admin';
import { isoToUkLocal, ukDateTime, ukLocalToIso } from '@/lib/utils/uk-time';
import type { WebinarInput } from '@/lib/validations/admin';
import { SaveBar } from './save-bar';
import { UploadField } from './upload-field';
import { useEditor } from './use-editor';
import { useHostLink } from './webinar-list';

const LENGTHS = ['30 min', '45 min', '1 hour', '1.5 hours', '2 hours', '2.5 hours', '3 hours', '4 hours'];

interface WebinarFormProps {
  webinar?: AdminWebinar;
  zoomReady: boolean;
  defaultPrice: number;
  children?: React.ReactNode;
}

type Values = WebinarInput & { makeZoom: boolean; tellHolders: boolean };

function startValues({ webinar, zoomReady, defaultPrice }: WebinarFormProps): Values {
  const amount = Number(webinar?.price.replace(/[£\s]/g, '') || NaN);
  return {
    title: webinar?.title ?? '',
    slug: webinar?.slug ?? '',
    expert: webinar?.expert ?? '',
    discipline: webinar?.discipline ?? '',
    outcomes: webinar?.outcomes ?? [],
    duration: webinar?.duration ? (/^\d+(\.\d+)?$/.test(webinar.duration) ? formatLength(webinar.duration) : webinar.duration) : '1 hour',
    price: webinar ? (Number.isFinite(amount) && amount > 0 ? amount : null) : defaultPrice,
    scheduledAt: webinar?.scheduledAt ? isoToUkLocal(webinar.scheduledAt) : '',
    status: webinar?.status ?? 'upcoming',
    joinUrl: webinar?.joinUrl ?? '',
    replayUrl: webinar?.replayUrl ?? '',
    makeZoom: zoomReady,
    tellHolders: true,
  };
}

export function WebinarForm(props: WebinarFormProps): React.ReactElement {
  const { webinar, zoomReady, children } = props;
  const startMeeting = useHostLink();
  const editor = useEditor<Values>({
    initial: startValues(props),
    save: ({ makeZoom, tellHolders, ...values }) => saveWebinar(webinar?.id ?? null, values, makeZoom, tellHolders),
    createdHref: webinar ? undefined : (id) => `/admin/webinars/${id}/edit`,
  });
  const { values, set, status } = editor;
  const isZoom = /zoom\.us\/j\//.test(values.joinUrl);
  const lengths = [...new Set([...LENGTHS, values.duration].filter(Boolean))];
  const outcomes = values.outcomes.filter((line) => line.trim());
  const holders = webinar?.tickets ?? 0;
  const isMoved = Boolean(values.scheduledAt) && values.scheduledAt.slice(0, 16) !== (webinar?.scheduledAt ? isoToUkLocal(webinar.scheduledAt) : '') && new Date(ukLocalToIso(values.scheduledAt)) > new Date();
  const hasNewReplay = Boolean(values.replayUrl) && !webinar?.replayUrl;
  const tell = (about: string): React.ReactElement => (
    <Switch
      label={`Email the ${holders === 1 ? 'person' : `${holders} people`} with a ticket`}
      description={about}
      labelPosition="start"
      labelSpacing="spread"
      width="100%"
      value={values.tellHolders}
      onChange={(tellHolders) => set({ tellHolders })}
    />
  );

  return (
    <>
      <div className="adm-editor">
        <form
          className="adm-form"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void editor.submit();
          }}
        >
          <section>
            <h2>About</h2>
            <TextInput label="Title" isRequired size="lg" width="100%" value={values.title} onChange={(title) => set({ title })} status={status('title')} />
            <div className="adm-pair">
              <TextInput label="Speaker" isRequired description="Name and role, as learners should see it" width="100%" value={values.expert} onChange={(expert) => set({ expert })} status={status('expert')} />
              <TextInput label="Subject" description="For example, Cardiology" width="100%" value={values.discipline} onChange={(discipline) => set({ discipline })} status={status('discipline')} />
            </div>
            <TextArea label="What learners will cover" description="One point on each line" rows={5} width="100%" value={values.outcomes.join('\n')} onChange={(text) => set({ outcomes: text ? text.split('\n') : [] })} status={status('outcomes')} />
          </section>

          <section id="date">
            <h2>Date and price</h2>
            <DateTimeInput
              label="Starts"
              description="UK time. Learners elsewhere see that it is UK time."
              hourFormat="24h"
              timeIncrement={15}
              width="100%"
              value={(values.scheduledAt || undefined) as ISODateTimeString | undefined}
              onChange={(value) => set({ scheduledAt: value ?? '' })}
              status={status('scheduledAt')}
            />
            {holders && isMoved ? tell('They get the new date, a calendar file and the choice of a refund.') : null}
            <div className="adm-pair">
              <Selector label="Length" width="100%" options={lengths.map((value) => ({ value, label: formatLength(value) }))} value={values.duration} onChange={(value) => set({ duration: value ?? '1 hour' })} status={status('duration')} />
              <NumberInput label="Price in pounds" min={0} step={0.5} width="100%" hasClear value={values.price} onChange={(price: number | null) => set({ price })} status={status('price')} description="Leave empty if it is not decided" />
            </div>
            <Selector
              label="Stage"
              width="100%"
              value={values.status}
              onChange={(value) => set({ status: (value ?? 'upcoming') as Values['status'] })}
              options={[
                { value: 'upcoming', label: 'Coming up' },
                { value: 'live', label: 'Happening now' },
                { value: 'recorded', label: 'Finished' },
              ]}
            />
          </section>

          <section id="joining">
            <h2>Joining</h2>
            {!values.joinUrl ? (
              <Switch
                label="Create a Zoom meeting when I save"
                description={zoomReady ? 'It uses the title, date and length above.' : 'Zoom is not connected, so paste a joining link instead.'}
                labelPosition="start"
                labelSpacing="spread"
                width="100%"
                isDisabled={!zoomReady}
                value={zoomReady && values.makeZoom}
                onChange={(makeZoom) => set({ makeZoom })}
              />
            ) : null}
            <TextInput label="Joining link" description="Ticket holders get this 15 minutes before the start. It is never shown on the page." width="100%" hasClear value={values.joinUrl} onChange={(joinUrl) => set({ joinUrl })} status={status('joinUrl')} />
            {webinar && isZoom && webinar.stage !== 'past' && webinar.stage !== 'replay' ? (
              <div className="adm-inline">
                <Button label="Start meeting as host" variant="secondary" size="md" onClick={() => void startMeeting(webinar.id)} />
                <p>If you change the date, title or length, the Zoom meeting changes too.</p>
              </div>
            ) : null}
          </section>

          <section id="replay">
            <h2>Replay</h2>
            <UploadField
              kind="video"
              label="Replay video"
              description="A YouTube, Vimeo or video file link. Only ticket holders are given it."
              value={values.replayUrl}
              onChange={(replayUrl) => set({ replayUrl, ...(replayUrl && webinar?.stage === 'past' && { status: 'recorded' }) })}
              status={status('replayUrl')}
            />
            {holders && hasNewReplay ? tell('They get a link to the replay when you save.') : null}
          </section>

          {webinar ? (
            <section>
              <h2>Web address</h2>
              <TextInput label="Address" description={`/webinars/${values.slug}. Changing it breaks links people have already shared.`} width="100%" value={values.slug} onChange={(slug) => set({ slug })} status={status('slug')} />
            </section>
          ) : null}
        </form>

        <aside>
          {children}
          <section className="adm-preview" aria-label="How learners see it">
            <h2>{values.title || 'Your title'}</h2>
            <p>{values.expert || 'Speaker'}</p>
            <dl>
              <dt>Date</dt>
              <dd>{values.scheduledAt ? `${ukDateTime(ukLocalToIso(values.scheduledAt))}, UK time` : 'Date to be confirmed'}</dd>
              <dt>Length</dt>
              <dd>{formatLength(values.duration || 'TBA')}</dd>
              <dt>Price</dt>
              <dd>{formatPrice(values.price === null ? 'TBA' : String(values.price))}</dd>
            </dl>
            {outcomes.length ? (
              <ul>
                {outcomes.map((line, index) => (
                  <li key={index}>{line}</li>
                ))}
              </ul>
            ) : null}
          </section>
        </aside>
      </div>
      <SaveBar editor={editor} />
    </>
  );
}
