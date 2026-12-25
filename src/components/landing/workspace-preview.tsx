import { Container } from '@/components/site/primitives';
import { cartridgeFiles } from '@/lib/landing/console';
import { drawCode, soundCode } from '@/lib/landing/examples';
import { m } from '@/paraglide/messages';

import { CodeBlock, Icon, Panel, PixelImage, SectionHeading } from './primitives';

// apps/glaux/src/system/workspace/render.rs renders placeholders for Map/SFX/Music.
const workspaceTools = [
  { id: 'code', available: true },
  { id: 'sprites', available: true },
  { id: 'map', available: false },
  { id: 'sfx', available: false },
  { id: 'music', available: false },
] as const;

// Static diagrams of the four waveforms supported by Glaux's audio API.
const waveforms = [
  { name: 'square', path: 'M2 22V6H18V22H34V6H50V22H62' },
  { name: 'triangle', path: 'M2 22L18 6L34 22L50 6L62 20' },
  { name: 'saw', path: 'M2 22L26 6V22L50 6V22L62 14' },
  {
    name: 'noise',
    path: 'M2 14L6 6L10 20L14 10L18 24L22 8L26 18L30 6L34 22L38 12L42 20L46 8L50 24L54 10L58 18L62 12',
  },
];

export function WorkspacePreview() {
  return (
    <section className="gx-section gx-surface gx-dither" id="create">
      <Container>
        <SectionHeading
          eyebrow={m.landing_create_eyebrow()}
          title={m.landing_create_title()}
          lead={m.landing_create_lead()}
        />
        <div className="gx-workspace-labels" aria-label={m.landing_create_hint()}>
          {workspaceTools.map(({ id, available }) => (
            <span
              className={`gx-workspace-label${available ? '' : ' gx-workspace-unavailable'}`}
              key={id}
            >
              <Icon name={id} small />
              {m[`landing_create_tabs_${id}`]()}
              {!available && <small>{m.landing_create_unavailable()}</small>}
            </span>
          ))}
          <span className="gx-small">{m.landing_create_hint()}</span>
        </div>
        <div className="mt-6 grid grid-cols-2 items-start gap-6 tablet-down:grid-cols-[1fr]">
          <div className="grid min-w-0 gap-6">
            <Panel icon="code" title={m.landing_create_tabs_code()} detail="code/main.luau">
              <CodeBlock code={drawCode} label={m.landing_create_tabs_code()} />
            </Panel>
            <Panel icon="sfx" title={m.landing_create_sound()} detail={m.landing_create_channels()}>
              <CodeBlock code={soundCode} label={m.landing_create_sound()} />
              <div className="gx-waves" aria-hidden="true">
                {waveforms.map(({ name, path }) => (
                  <div key={name}>
                    <svg viewBox="0 0 64 28" preserveAspectRatio="none">
                      <path d={path} />
                    </svg>
                    <small>{name}</small>
                  </div>
                ))}
              </div>
            </Panel>
            <Panel icon="code" title={m.landing_create_folder()} detail="my-game/">
              <ul className="gx-files">
                {cartridgeFiles.map(({ id, name }) => (
                  <li key={id}>
                    <b>{name}</b>
                    <span>{m[`landing_create_files_${id}`]()}</span>
                  </li>
                ))}
              </ul>
            </Panel>
          </div>
          <div className="grid min-w-0 gap-6">
            <Panel icon="sprites" title={m.landing_create_tabs_sprites()} detail="128×136">
              <div className="flex gap-5 bg-[#181215] p-5 phone-down:gap-4 phone-down:p-4">
                <PixelImage
                  file="signal-lost-sprites.png"
                  alt={m.landing_alt_sprites()}
                  width={128}
                  height={136}
                  pending={m.landing_missing()}
                  className="w-64 max-w-[60%] shrink-0 self-start phone-down:max-w-[58%]"
                />
                <div className="min-w-0">
                  <PixelImage
                    file="master-palette.png"
                    alt={m.landing_alt_palette()}
                    width={16}
                    height={16}
                    pending={m.landing_missing()}
                    className="mb-3 w-32 max-w-full"
                  />
                  <p className="gx-small phone-down:text-xs/[18px]">{m.landing_create_palette()}</p>
                </div>
              </div>
            </Panel>
            <Panel icon="code" title={m.landing_create_run()} detail="F5">
              <div className="bg-[#181215] p-4">
                <div className="gx-frame">
                  <PixelImage
                    file="signal-lost-title.png"
                    alt={m.landing_alt_title()}
                    width={320}
                    height={240}
                    pending={m.landing_missing()}
                  />
                </div>
              </div>
            </Panel>
          </div>
        </div>
      </Container>
    </section>
  );
}
