import { ImageZoom } from 'fumadocs-ui/components/image-zoom';

/** Widest a figure is shown, in CSS pixels: the text column of a page. */
const COLUMN = 736;
/** Narrowest text column of a phone in use. A wider figure is shrunk there, so it can be enlarged. */
const PHONE_COLUMN = 320;

interface FigureProps {
  src: string;
  alt: string;
  /** Size of the image file. The Markdown plugin writes both as text. */
  width: string;
  height: string;
  /** The caption. */
  title?: string;
}

/** An image of the manual. It is pixel art, so it is shown twice its size where that fits, else at its size. */
export function Figure({ src, alt, width, height, title }: FigureProps) {
  const scale = Number(width) * 2 <= COLUMN ? 2 : 1;
  const image = {
    src,
    width: Number(width) * scale,
    height: Number(height) * scale,
    className: 'gx-docs-pixels',
  };
  return (
    <figure className="gx-docs-figure">
      {image.width > PHONE_COLUMN ? (
        <ImageZoom
          {...image}
          alt={alt}
          zoomInProps={{ className: image.className }}
          caption={title}
        />
      ) : (
        <img {...image} alt={alt} />
      )}
      {title && <figcaption>{title}</figcaption>}
    </figure>
  );
}
