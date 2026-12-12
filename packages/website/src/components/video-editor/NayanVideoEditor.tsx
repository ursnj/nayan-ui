import { NImage, NLink, NView, NText, type NIconProps } from 'nayan-ui/components';
import { NPathIcon } from 'nayan-ui/icons/outline';
import type { ComponentType } from 'react';
import {
  BlendIcon,
  LayersIcon,
  MonitorPlayIcon,
  PackageIcon,
  PaletteIcon,
  TypeIcon,
  Volume2Icon,
  Wand2Icon,
} from 'nayan-ui/icons/named';
import { GithubOutline } from '@/design/Icons';
import TagsList from '@/components/helpers/TagsList';
import { VIDEO_EDITOR_NAME, platformPageTitle } from '@/services/seo';
import { tagsForReference } from '@/services/ui/reference-tags';
import {
  CtaPanel,
  FaqList,
  FeatureCard,
  PageHero,
  Section,
  SectionHeader,
} from "@/design/Primitives";
import {
  ACCENT_SOFT,
  BUTTON_PRIMARY,
  BUTTON_SECONDARY,
  CARD,
  CARD_PAD,
  GRID_GAP,
  H3,
  H4_CARD,
} from "@/design/system";
import { DESTINATIONS, EDITOR_URL, FACTS, FAQS, SOURCE_URL, STEPS } from "./content";

function featureIcon(Icon: ComponentType<NIconProps>) {
  return function FeatureIcon({ className }: { className?: string }) {
    return <Icon className={className} color="currentColor" style={{ width: undefined, height: undefined }} />;
  };
}

const MonitorPlay = featureIcon(MonitorPlayIcon);
const Package = featureIcon(PackageIcon);

const FEATURES = [
  {
    icon: featureIcon(LayersIcon),
    title: "Multi-track timeline",
    body: "Stack video, music, voice-over and titles on as many tracks as you need, and move any of it without disturbing the rest.",
  },
  {
    icon: featureIcon(Wand2Icon),
    title: "Remove a green screen",
    body: "Drop out the background behind your subject and put anything you like there instead, with edges that still look believable.",
  },
  {
    icon: featureIcon(PaletteIcon),
    title: "Colour presets and adjustments",
    body: "Fifteen one-click looks, from warm and sunny to cold and cinematic, each with a dial so you can take it as far as you want.",
  },
  {
    icon: featureIcon(BlendIcon),
    title: "Smooth cuts between shots",
    body: "Eighteen transitions — fades, wipes, slides, zooms and a whip pan — for when a hard cut is not what the moment needs.",
  },
  {
    icon: featureIcon(TypeIcon),
    title: "Titles and captions",
    body: "Add readable text anywhere on the frame, pick a style, and have it appear with a little animation rather than just popping in.",
  },
  {
    icon: featureIcon(Volume2Icon),
    title: "Audio controls",
    body: "Balance your levels, fade music under speech, slow a clip down or run it backwards — and the audio never drifts out of step.",
  },
];

const EditorScreenshot = () => (
  <NView tag="div" className="site-hero-media relative [border:1px_solid_var(--border)] [border-radius:1.5rem] [background:color-mix(in_srgb,_var(--tone-paper,_var(--surface-secondary))_48%,_var(--surface))] [box-shadow:0_18px_44px_color-mix(in_srgb,_var(--tone,_var(--accent))_15%,_transparent)] min-w-0 overflow-hidden p-1.5 sm:p-2">
    <NImage
      src="/video-editor/editor-light.png"
      alt="The Nayan Video Editor: a media library on the left, the preview in the middle, clip properties on the right and a multi-track timeline along the bottom."
      width={1600}
      height={1000}
      className="block w-full rounded-lg dark:hidden"
    />
    <NImage
      src="/video-editor/editor-dark.png"
      alt="The Nayan Video Editor: a media library on the left, the preview in the middle, clip properties on the right and a multi-track timeline along the bottom."
      width={1600}
      height={1000}
      className="hidden w-full rounded-lg dark:block"
    />
  </NView>
);

const NayanVideoEditor = () => (
  <>
    <PageHero
      media={<EditorScreenshot />}
      breadcrumb={[{ label: "Home", href: "/" }, { label: VIDEO_EDITOR_NAME }]}
      title={platformPageTitle(VIDEO_EDITOR_NAME, "the Web")}
      titleAccent="Cut, colour and export in your browser"
      lead="Build your cut on a multi-track timeline, add captions and export up to 4K. Your footage stays on your device."
      actions={
        <>
          <NLink href={EDITOR_URL} target="_blank" rel="noopener noreferrer" className={BUTTON_PRIMARY}>
            <MonitorPlay className="h-5 w-5 shrink-0" />
            Open the editor
          </NLink>
          <NLink
            href={SOURCE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={BUTTON_SECONDARY}
          >
            <NPathIcon {...GithubOutline} size={20} color="currentColor" className="shrink-0" />
            View source
          </NLink>
        </>
      }
      pills={FACTS}
      note="MIT licensed · Works offline"
    />

    <Section id="features" labelledBy="features-heading">
      <SectionHeader
        eyebrow="Features"
        id="features-heading"
        title="Timeline, colour and sound"
      />
      <NView tag="div" className={`grid sm:grid-cols-2 lg:grid-cols-3 ${GRID_GAP}`}>
        {FEATURES.map((feature) => (
          <FeatureCard
            key={feature.title}
            icon={feature.icon}
            title={feature.title}
            body={feature.body}
          />
        ))}
      </NView>
    </Section>

    <Section id="how-it-works" labelledBy="how-heading">
      <SectionHeader
        eyebrow="How it works"
        id="how-heading"
        title="How to edit a video in your browser"
        lead="Four steps from a folder of clips to something you can post. No sign-up in front of any of them."
      />
      <NView tag="ol" className={`grid sm:grid-cols-2 lg:grid-cols-4 ${GRID_GAP}`}>
        {STEPS.map((step, index) => (
          <NView tag="li" key={step.title} className={`${CARD} ${CARD_PAD}`}>
            <NText tag="span" className={`mb-4 flex h-8 w-8 items-center justify-center rounded-lg border font-mono text-xs font-semibold ${ACCENT_SOFT}`}>
              {index + 1}
            </NText>
            <NText tag="h3" className={`mb-2 ${H4_CARD}`}>{step.title}</NText>
            <NText tag="p" className="text-sm leading-relaxed text-muted">{step.body}</NText>
          </NView>
        ))}
      </NView>
    </Section>

    <Section id="destinations" labelledBy="destinations-heading">
      <SectionHeader
        eyebrow="Wherever it is going"
        id="destinations-heading"
        title="Made for the shapes people actually post"
        lead="Pick the shape once and the preview, the guides and the export all follow it."
      />
      <NView tag="div" className={`grid sm:grid-cols-3 ${GRID_GAP}`}>
        {DESTINATIONS.map((item) => (
          <NView tag="div" key={item.title} className={`${CARD} ${CARD_PAD}`}>
            <NText tag="h3" className={`mb-2 ${H3}`}>{item.title}</NText>
            <NText tag="p" className="text-sm leading-relaxed text-muted">{item.body}</NText>
          </NView>
        ))}
      </NView>

      <NView tag="div" className={`${CARD} ${CARD_PAD} mt-5`}>
        <NText tag="h3" className={H3}>Your project, in one file</NText>
        <NText tag="p" className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
          Saving gives you a single file with the timeline and all of your media inside it, so you
          can close the tab, move to another machine and pick up exactly where you left off.
        </NText>
      </NView>
    </Section>

    <Section id="faq" labelledBy="faq-heading">
      <SectionHeader eyebrow="FAQ" id="faq-heading" title="Frequently asked questions" />
      <FaqList faqs={FAQS} />
    </Section>

    <Section id="topics" labelledBy="topics-heading">
      <SectionHeader id="topics-heading" title="Video editing topics" />
      <TagsList tags={tagsForReference('/video-editor')} />
    </Section>

    <CtaPanel
      title="Open a tab and start cutting"
      lead="Nothing to install, nothing to sign up for and nothing to upload. Drop a clip in and go."
    >
      <NLink href={EDITOR_URL} target="_blank" rel="noopener noreferrer" className={BUTTON_PRIMARY}>
        <MonitorPlay className="h-5 w-5 shrink-0" />
        Open the editor
      </NLink>
      <NLink href="/react/installation" className={BUTTON_SECONDARY}>
        <Package className="h-5 w-5 shrink-0" />
        Browse the component library
      </NLink>
    </CtaPanel>
  </>
);

export default NayanVideoEditor;
