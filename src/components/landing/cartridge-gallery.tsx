import { ArrowRight } from 'lucide-react';

import { Container } from '@/components/site/primitives';
import { runExampleCommands } from '@/lib/landing/examples';
import { repositoryUrl } from '@/lib/landing/navigation';
import { track } from '@/lib/posthog';
import { m } from '@/paraglide/messages';

import { CodeBlock, PixelImage, SectionHeading } from './primitives';

// Existing cartridges in Glaux's examples/ directory, with their original assets.
const examples = [
  {
    description: m.landing_games_rows_loot,
    name: 'Loot Rain',
    directory: 'loot-rain',
    image: 'loot-rain-gameplay.png',
    alt: m.landing_alt_loot,
    width: 320,
    height: 240,
    className: 'gx-shot-screen',
  },
  {
    description: m.landing_games_rows_sprites,
    name: 'Sprites',
    directory: 'sprites',
    image: 'micro-asset-pack.png',
    alt: m.landing_alt_micro,
    width: 64,
    height: 64,
    className: 'gx-shot-sprite',
  },
  {
    description: m.landing_games_rows_palettes,
    name: 'Palettes',
    directory: 'palettes',
    image: 'palettes-sprites.png',
    alt: m.landing_alt_palettes,
    width: 48,
    height: 16,
    className: 'gx-shot-strip',
  },
] as const;

export function CartridgeGallery() {
  return (
    <section className="gx-section" id="games">
      <Container>
        <SectionHeading
          eyebrow={m.landing_games_eyebrow()}
          title={m.landing_games_title()}
          lead={m.landing_games_lead()}
        />
        <div className="mt-12 grid grid-cols-[minmax(0,7fr)_minmax(0,5fr)] gap-12 desktop-down:grid-cols-[1fr_1fr] desktop-down:gap-6 tablet-down:grid-cols-[1fr] tablet-down:gap-8">
          <article className="gx-game-feature">
            <div className="gx-stage">
              <PixelImage
                file="signal-lost-title.png"
                alt={m.landing_alt_title()}
                width={320}
                height={240}
                pending={m.landing_missing()}
              />
            </div>
            <div className="gx-game-body">
              <div className="flex flex-wrap items-center gap-2">
                <span className="gx-tag gx-tag-gold">{m.landing_games_featured()}</span>
                <span className="gx-tag">Luau</span>
                <span className="gx-tag gx-tag-pink">{m.landing_games_genre()}</span>
              </div>
              <h3>Signal Lost</h3>
              <p>{m.landing_games_description()}</p>
              <p className="gx-small">{m.landing_games_controls()}</p>
              <a
                className="gx-text-link"
                href={`${repositoryUrl}/tree/main/examples/signal-lost`}
                onClick={() => track('github_clicked', { source: 'examples_gallery' })}
              >
                Signal Lost <ArrowRight size={16} aria-hidden="true" />
              </a>
            </div>
          </article>
          <div className="grid min-w-0 gap-6">
            {examples.map((example) => (
              <article className="gx-game-row" key={example.directory}>
                <div className="gx-stage">
                  <PixelImage
                    file={example.image}
                    alt={example.alt()}
                    width={example.width}
                    height={example.height}
                    className={example.className}
                    pending={m.landing_missing()}
                  />
                </div>
                <div>
                  <h3>
                    <a
                      href={`${repositoryUrl}/tree/main/examples/${example.directory}`}
                      onClick={() => track('github_clicked', { source: 'examples_gallery' })}
                    >
                      {example.name}
                    </a>
                  </h3>
                  <p>{example.description()}</p>
                </div>
              </article>
            ))}
            <div className="min-w-0">
              <p className="gx-small mb-3">{m.landing_games_run()}</p>
              <CodeBlock code={runExampleCommands} label={m.landing_games_run()} terminal />
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
