/**
 * Fallback slide generator for when Gemini API is rate-limited, offline, or unconfigured.
 */

export function generateFallbackSlides({
  topic = 'Modern Digital Product',
  presentationType = 'pitch',
  totalSlides = 6,
  theme = 'auto',
  layout = 'auto',
  frames = [],
  useFrameNames = false,
}) {
  const cleanTopic = topic.length > 55 ? topic.substring(0, 55) + '...' : topic;

  let styleDescriptor = 'modern presentation design, clean vector art, corporate tech';
  if (theme === 'dark') {
    styleDescriptor = 'dark mode background, glowing neon violet accents, 3D futuristic render';
  } else if (theme === 'minimal') {
    styleDescriptor = 'minimalist editorial, elegant typography, generous whitespace';
  }

  const prototypes = [
    {
      tag: 'Problem',
      title: 'Current Workflow Inefficiencies',
      subtitle: `Addressing the primary operational friction and fragmentation observed in ${cleanTopic}.`,
      layout: 'two-column',
      visual: 'waves',
      points: [
        'Manual deck creation and repetitive layer formatting waste valuable designer hours',
        'Disconnected handoffs lead to design token divergence and inconsistent branding',
        'Lack of real-time sync between live Figma canvas frames and presentation decks',
      ],
      description: `Addressing the primary operational friction and fragmentation observed in ${cleanTopic}. Teams often spend hours formatting slides rather than focusing on high-leverage storytelling.\n\nDocumenting these friction points establishes clear justification for automation, reduced turnaround times, and unified design token standards.`,
      imagePrompt: `Problem visualization diagram for ${cleanTopic}, modern interface wireframes, ${styleDescriptor}`,
    },
    {
      tag: 'Solution',
      title: 'The SlideFlow Integrated Solution',
      subtitle: 'A single workspace to turn frames, prompts, and docs into presentation-ready decks.',
      layout: 'title-image',
      visual: 'ui-card',
      points: [
        'Instant multi-source generation directly inside the Figma environment',
        'Dynamic layout engine adapting seamlessly to cards, grids, and columns',
        'Automatic Figma design style inheritance for color tokens and typography',
      ],
      description: `Introducing an integrated presentation engine built directly inside Figma. SlideFlow transforms prompts, live canvas selections, and text notes into editable slides in seconds.\n\nEvery slide is rendered as native Figma auto-layout frames, ensuring complete editability and brand consistency.`,
      imagePrompt: `Clean software product dashboard mockup for ${cleanTopic}, elegant UI card, ${styleDescriptor}`,
    },
    {
      tag: 'Features',
      title: 'Core System Capabilities',
      subtitle: 'Designed for speed, visual excellence, and complete designer autonomy.',
      layout: 'list',
      visual: 'cubes',
      points: [
        'Smart layout switching between 10 wireframe presets in one click',
        'Curated visual asset library: images, 3D shapes, and vector illustrations',
        'Seamless export to editable Figma frames, PPTX, PDF, and PNG images',
      ],
      description: `Our feature suite combines generative intelligence with battle-tested presentation heuristics. Designers retain full creative control over layout, styling, and copy.\n\nModular design components make it trivial to customize every detail for client reviews, pitches, and case studies.`,
      imagePrompt: `Abstract 3D isometric geometric blocks representing features, ${styleDescriptor}`,
    },
    {
      tag: 'Impact',
      title: 'Measurable Velocity Gains',
      subtitle: 'Accelerating team output and eliminating repetitive slide production overhead.',
      layout: 'process',
      visual: 'architecture',
      points: [
        '3.4x faster presentation turnaround times across sprint reviews',
        '80% reduction in manual copy-paste overhead between design and presentation tools',
        'Unified visual consistency across all team deliverables and stakeholder reviews',
      ],
      description: `Early adopters report transformative efficiency improvements. By automating slide generation and layout scaffolding, teams save hours on every presentation cycle.\n\nQuantitative benchmarking proves sustained time savings across design, product, and leadership teams.`,
      imagePrompt: `Clean growth chart and analytics dashboard showing upward trajectory, ${styleDescriptor}`,
    },
    {
      tag: 'Roadmap',
      title: 'Strategic Horizon & Next Steps',
      subtitle: 'Continuous product innovation and community-driven design enhancements.',
      layout: 'comparison',
      visual: 'workspace',
      points: [
        'Phase 1: Multi-modal canvas frame vision analysis and auto-titling',
        'Phase 2: One-click export to native PowerPoint PPTX and high-res PDF',
        'Phase 3: Team-wide shared design match presets and custom design systems',
      ],
      description: `Our forward roadmap outlines targeted milestones to expand workflow automation across design systems and presentation handoffs.\n\nWe prioritize seamless collaboration, enterprise security, and frictionless team adoption.`,
      imagePrompt: `Strategic product roadmap visualization with milestones and glowing nodes, ${styleDescriptor}`,
    },
  ];

  const slides = [];

  // 1. Cover Slide
  slides.push({
    id: 1,
    tag: presentationType ? presentationType.toUpperCase() : 'PRODUCT PITCH',
    title: cleanTopic,
    subtitle: `A comprehensive overview and strategic blueprint for ${cleanTopic}.`,
    description: `A strategic deck exploring market opportunities, solution architecture, and milestones for ${cleanTopic}.\n\nBuilt with SlideFlow to accelerate design communication and alignment.`,
    layout: 'title-image',
    visual: 'ui-card',
    points: [
      'Problem definition and market opportunity',
      'Integrated product architecture and solution',
      'Strategic timeline and impact metrics',
    ],
    imagePrompt: `Hero presentation visual for ${cleanTopic}, inspiring technology cover illustration, ${styleDescriptor}`,
  });

  // 2. Intermediate Content Slides
  const neededContentCount = Math.max(1, totalSlides - 2);
  for (let i = 0; i < neededContentCount; i++) {
    const proto = prototypes[i % prototypes.length];
    let slideTitle = proto.title;

    if (useFrameNames && Array.isArray(frames) && frames[i] && frames[i].name) {
      slideTitle = frames[i].name;
    } else if (i >= prototypes.length) {
      slideTitle = `${proto.title} (Part ${Math.floor(i / prototypes.length) + 1})`;
    }

    const slideLayout = layout && layout !== 'auto' && layout !== 'modern' ? layout : proto.layout;
    const isTextColumn = slideLayout === 'two-column' || slideLayout === 'three-column';

    slides.push({
      id: i + 2,
      tag: proto.tag,
      title: slideTitle,
      subtitle: proto.subtitle,
      description: proto.description,
      layout: slideLayout,
      visual: proto.visual,
      points: proto.points,
      imagePrompt: isTextColumn ? '' : proto.imagePrompt,
    });
  }

  // 3. Thank You / Closing Slide
  slides.push({
    id: slides.length + 1,
    tag: 'THANK YOU',
    title: 'Thank You for Your Time',
    subtitle: `Let's collaborate to bring ${cleanTopic} to life.`,
    description: `We appreciate your engagement and welcome feedback, questions, and collaborative next steps.\n\nLet's connect to drive forward our shared vision and project milestones.`,
    layout: 'title-only',
    visual: 'workspace',
    points: [
      'Open for live Q&A and technical deep dives',
      'Interactive prototype walkthroughs available upon request',
      'Follow-up roadmap and milestone documentation provided',
    ],
    imagePrompt: '',
  });

  return slides;
}

