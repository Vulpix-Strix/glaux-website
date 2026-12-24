import { InlineTOC } from 'fumadocs-ui/components/inline-toc';
import { Tab, Tabs } from 'fumadocs-ui/components/tabs';
import { TypeTable } from 'fumadocs-ui/components/type-table';
import defaultComponents from 'fumadocs-ui/mdx';
import type { MDXComponents } from 'mdx/types';

import { AnimatedClip } from './blocks/animation';
import { ImageComparison } from './blocks/comparison';
import { ArticleFigure, EditorialNotice, GameCard, ResourceCard } from './blocks/content';
import { EventCard } from './blocks/event';
import { ArticleGallery } from './blocks/gallery';
import { Metric, Milestone } from './blocks/metrics';
import { ArticleVideo } from './blocks/video';

export const editorialComponents = {
  ...defaultComponents,
  InlineTOC,
  Tab,
  Tabs,
  TypeTable,
  ArticleGallery,
  ImageComparison,
  ArticleVideo,
  AnimatedClip,
  EventCard,
  Metric,
  Milestone,
  ArticleFigure,
  EditorialNotice,
  GameCard,
  ResourceCard,
} satisfies MDXComponents;
