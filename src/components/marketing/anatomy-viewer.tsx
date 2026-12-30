'use client';

import { useState } from 'react';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Specimen } from './specimen/specimen';
import { SPECIMENS, type SpecimenId } from './specimen/specimens';

const openingSlice = (id: SpecimenId): number => SPECIMENS[id].opening ?? 0.75;

const IDS: SpecimenId[] = ['heart', 'eye', 'ear', 'lungs'];

export function AnatomyViewer({ initial = 'heart' }: { initial?: SpecimenId }): React.ReactElement {
  const [id, setId] = useState<SpecimenId>(initial);
  const [slice, setSlice] = useState(() => openingSlice(initial));
  const [playing, setPlaying] = useState(true);
  const [selected, setSelected] = useState<string>(SPECIMENS[initial].labels[0].id);
  const spec = SPECIMENS[id];

  return (
    <div className="mu-viewer">
      <div className="mu-viewer-stage">
        <div className="mu-viewer-bar">
          <SegmentedControl
            label="Model"
            value={id}
            onChange={(value) => {
              const next = value as SpecimenId;
              setId(next);
              setSelected(SPECIMENS[next].labels[0].id);
              setSlice(openingSlice(next));
            }}
          >
            {IDS.map((key) => (
              <SegmentedControlItem key={key} value={key} label={SPECIMENS[key].name} />
            ))}
          </SegmentedControl>
          <button type="button" className="mu-pause" onClick={() => setPlaying(!playing)}>
            {playing ? 'Pause motion' : 'Play motion'}
          </button>
        </div>
        <Specimen
          id={id}
          slice={slice}
          onSliceChange={setSlice}
          playing={playing}
          showLabels
          activeLabel={selected}
          onLabelSelect={setSelected}
        />
      </div>
      <ol className="mu-key">
        {spec.labels.map((label) => (
          <li key={label.id} className={selected === label.id ? 'is-active' : ''}>
            <button type="button" aria-expanded={selected === label.id} onClick={() => setSelected(label.id)}>
              {label.name}
            </button>
            {selected === label.id ? <p>{label.note}</p> : null}
          </li>
        ))}
      </ol>
    </div>
  );
}
