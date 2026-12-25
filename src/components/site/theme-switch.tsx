import { ThemeSwitch } from 'fumadocs-ui/layouts/shared/slots/theme-switch';

const shared =
  'shrink-0 rounded-gx p-0 [&_svg]:rounded-none [&_svg:first-child]:border-r [&_svg:first-child]:border-gx-border';

const variants = {
  editorial: '[&_svg]:size-11 [&_svg]:p-3',
  credits: 'cursor-pointer border-gx-border-strong [&_svg]:size-11 [&_svg]:p-3',
  // The docs top bar is more compact and tints the active icon.
  docs: 'border-gx-border-strong [&_svg]:size-9.5 [&_svg]:p-2.5 [&_svg.bg-fd-accent]:bg-gx-accent-subtle',
};

export function SiteThemeSwitch({ variant }: { variant: keyof typeof variants }) {
  return <ThemeSwitch className={`${shared} ${variants[variant]}`} />;
}
