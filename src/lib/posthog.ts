// oxlint-disable-next-line import/no-named-as-default -- the default export is the documented entry point
import posthog from 'posthog-js';

import { siteUrl } from '@/lib/site';
import type { Locale } from '@/paraglide/runtime';

/** Every event the site sends. Names are stable and independent of the UI language. */
export interface AnalyticsEvents {
  // No binaries are published yet, so there is no platform or version to report.
  download_clicked: { source: 'header' | 'hero' | 'footer' | 'docs_topbar' | 'docs_drawer' };
  github_clicked: {
    source:
      | 'footer'
      | 'docs_topbar'
      | 'docs_drawer'
      | 'news_empty'
      | 'download_source'
      | 'examples_gallery';
  };
  docs_opened: {
    source: 'hero' | 'features' | 'learn_guides' | 'learn_api' | 'footer' | 'editorial_listing';
  };
  article_shared: { article_type: 'news' | 'blog'; slug: string; method: 'copy_link' | 'email' };
  language_changed: { from_language: Locale; to_language: Locale };
  feature_interacted: {
    feature: 'docs_version';
    action: 'select_release' | 'select_prerelease' | 'select_development';
  };
}

interface PostHogConfig {
  token: string;
  host: string;
}

/** Returns nothing when either variable is missing, which keeps PostHog disabled. */
export function readPostHogConfig(env: {
  VITE_PUBLIC_POSTHOG_PROJECT_TOKEN?: string;
  VITE_PUBLIC_POSTHOG_HOST?: string;
}): PostHogConfig | undefined {
  const token = env.VITE_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();
  const host = env.VITE_PUBLIC_POSTHOG_HOST?.trim();
  return token && host ? { token, host } : undefined;
}

let enabled = false;

/** Browser only, and only on the production host. Safe to call more than once, and never throws. */
export function initializePostHog(): void {
  if (enabled || typeof window === 'undefined') return;
  // Local development and previews stay out of the production data.
  if (window.location.hostname !== new URL(siteUrl).hostname) return;
  const config = readPostHogConfig(import.meta.env);
  if (!config) return;
  try {
    posthog.init(config.token, {
      api_host: config.host,
      // Pageviews come from history changes, which covers TanStack Router's client navigation.
      capture_pageview: 'history_change',
      // The automatic features the site does not use are turned off. Other options keep the
      // library's defaults, which include page leave events.
      autocapture: false,
      capture_dead_clicks: false,
      capture_heatmaps: false,
      rageclick: false,
      disable_session_recording: true,
      disable_surveys: true,
      disable_web_experiments: true,
      // Also stops the remote config request, so the project settings in PostHog never reach the
      // SDK. Features they would turn on have to be enabled here.
      advanced_disable_flags: true,
      capture_performance: { web_vitals: true },
      person_profiles: 'identified_only',
    });
    enabled = true;
  } catch {
    // Analytics must never affect the page.
  }
}

/** Uses `sendBeacon` so events survive links that unload the page right after the click. */
export function track<E extends keyof AnalyticsEvents>(
  event: E,
  properties: AnalyticsEvents[E],
): void {
  if (!enabled) return;
  try {
    posthog.capture(event, properties, { transport: 'sendBeacon' });
  } catch {
    // Analytics must never affect the page.
  }
}
