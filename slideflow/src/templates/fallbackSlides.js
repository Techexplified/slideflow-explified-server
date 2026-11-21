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

  const isExplicitPitch = /pitch\s*deck|investor|seed\s*round|series\s*[a-z]|fundrais|saas\s*product|our\s*startup|business\s*model|b2b\s*sales/i.test(cleanTopic);
  const isInformational = !isExplicitPitch && (
    /explain|showcase|famous|top\s*\d|history|guide|overview|introduction|intro|about|best|explore|types\s*of|comparison|deep\s*dive|learn|curate|collection|anime|movie|science|art|culture/i.test(cleanTopic) ||
    !/tool|app|platform|product|startup|software|b2b/i.test(cleanTopic)
  );

  const prototypes = isInformational
    ? [
        {
          tag: 'Origins',
          title: 'Foundations & Cultural Roots',
          subtitle: `Exploring the historical background and early milestones of ${cleanTopic}.`,
          layout: 'two-column',
          visual: 'waves',
          points: [
            'Pioneering Milestones: Early breakthrough works that defined the medium',
            'Creative Evolution: Transitioning from foundational techniques to modern artistry',
            'Cultural Resonance: Blending rich tradition with universal global appeal',
          ],
          description: `Tracing the pivotal origins and historical evolution of ${cleanTopic}. Early pioneers pushed storytelling boundaries and established timeless narrative conventions.\n\nUnderstanding this foundational era reveals how the medium matured into a worldwide phenomenon.`,
          imagePrompt: `Historical evolution and cultural origins of ${cleanTopic}, vintage artistic style, ${styleDescriptor}`,
        },
        {
          tag: 'Masterpieces',
          title: 'Iconic Works & Defining Titles',
          subtitle: `A curated spotlight on the most renowned series and standout creations in ${cleanTopic}.`,
          layout: 'image-right',
          visual: 'ui-card',
          points: [
            'Legendary Classics: Milestone works that shaped entire generations',
            'Compelling Narrative Depth: Complex character arcs and high-stakes worldbuilding',
            'Artistic Innovation: Bold cinematography, iconic soundtracks, and visual spectacle',
          ],
          description: `Highlighting the definitive masterpieces that represent the pinnacle of ${cleanTopic}. These celebrated titles captured widespread critical acclaim and loyal global fanbases.\n\nEach work showcases unparalleled creativity, emotional depth, and genre-defining storytelling.`,
          imagePrompt: `Montage of iconic masterpieces and legendary characters in ${cleanTopic}, dynamic dramatic lighting, ${styleDescriptor}`,
        },
        {
          tag: 'Spotlight',
          title: 'Modern Hits & New Frontiers',
          subtitle: 'Contemporary phenomena that have captivated modern audiences worldwide.',
          layout: 'image-left',
          visual: 'cubes',
          points: [
            'Breakthrough Production: Cutting-edge animation techniques and cinematic visual fidelity',
            'Global Streaming Dominance: Reaching millions of viewers across digital platforms',
            'Diverse Storytelling: Subverting traditional tropes with fresh psychological narratives',
          ],
          description: `The modern era has brought unprecedented technical mastery and worldwide cultural reach. New creators continually push aesthetic and conceptual boundaries.\n\nThese contemporary triumphs continue to set new box-office records and inspire global communities.`,
          imagePrompt: `Modern cinematic spectacle and cutting-edge visual art in ${cleanTopic}, vibrant neon tones, ${styleDescriptor}`,
        },
        {
          tag: 'Impact',
          title: 'Global Influence & Legacy',
          subtitle: 'Examining the lasting footprint and mainstream cultural prominence.',
          layout: 'process',
          visual: 'architecture',
          points: [
            'Mainstream Crossover: Influencing global fashion, cinema, gaming, and design',
            'Vibrant Fandoms: Massive international conventions and engaged online communities',
            'Enduring Legacy: Inspiring future storytellers and shaping creative industries',
          ],
          description: `Beyond entertainment, ${cleanTopic} has evolved into a formidable global cultural force. Its stylistic influences resonate across contemporary media and creative industries.\n\nThe resulting creative ecosystem continues to thrive, uniting diverse audiences worldwide.`,
          imagePrompt: `Global community, cultural festival, and international creative influence of ${cleanTopic}, ${styleDescriptor}`,
        },
      ]
    : [
        {
          tag: 'Problem',
          title: 'Current Workflow Inefficiencies',
          subtitle: `Addressing the primary operational friction and fragmentation observed in ${cleanTopic}.`,
          layout: 'two-column',
          visual: 'waves',
          points: [
            'Manual workflows and repetitive formatting waste valuable hours',
            'Disconnected tools lead to design token divergence and inconsistent branding',
            'Lack of real-time synchronization between live canvas frames and presentation decks',
          ],
          description: `Addressing the primary operational friction and fragmentation observed in ${cleanTopic}. Teams often spend hours formatting slides rather than focusing on high-leverage storytelling.\n\nDocumenting these friction points establishes clear justification for automation and unified standards.`,
          imagePrompt: `Problem visualization diagram for ${cleanTopic}, modern interface wireframes, ${styleDescriptor}`,
        },
        {
          tag: 'Solution',
          title: 'The Integrated Solution',
          subtitle: `A unified platform delivering scalable performance and workflow acceleration for ${cleanTopic}.`,
          layout: 'title-image',
          visual: 'ui-card',
          points: [
            'Instant multi-source generation directly inside the workflow environment',
            'Dynamic layout engine adapting seamlessly to cards, grids, and columns',
            'Automatic style inheritance for brand tokens and visual consistency',
          ],
          description: `Introducing an integrated presentation engine built directly inside Figma. Transform prompts, live canvas selections, and text notes into editable slides in seconds.\n\nEvery slide is rendered as native Figma auto-layout frames, ensuring complete editability and brand consistency.`,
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
          subtitle: 'Accelerating team output and eliminating repetitive production overhead.',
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

  // 1. Cover Slide (Starting Title & PPT Overview)
  const coverLayout = layout && layout !== 'auto' && layout !== 'modern' ? layout : 'title-image';
  const coverNeedsImage = coverLayout !== 'title-only' && coverLayout !== 'two-column' && coverLayout !== 'three-column';
  slides.push({
    id: 1,
    tag: 'COVER',
    title: cleanTopic,
    subtitle: isInformational
      ? `An in-depth exploration, breakdown, and showcase of ${cleanTopic}.`
      : `A comprehensive overview and strategic blueprint for ${cleanTopic}.`,
    description: isInformational
      ? `A curated deep dive into ${cleanTopic}, exploring standout highlights, foundational history, and cultural impact.\n\nThis presentation offers a structured overview designed to inform, inspire, and illuminate key aspects of the topic.`
      : `A strategic executive briefing exploring core vision, market landscape, technical architecture, and execution milestones for ${cleanTopic}.\n\nThis presentation outlines the scope, objectives, and deliverables designed to align stakeholders and drive immediate execution.`,
    layout: coverLayout,
    visual: 'ui-card',
    points: isInformational
      ? ['Historical foundations and cultural context', 'Curated highlights and iconic works', 'Modern impact and creative legacy']
      : ['Problem definition and market opportunity', 'Integrated product architecture and solution', 'Strategic timeline and impact metrics'],
    imagePrompt: coverNeedsImage ? `Inspiring presentation cover illustration for ${cleanTopic}, ${styleDescriptor}` : '',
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
    subtitle: isInformational
      ? `We appreciate your engagement and hope you enjoyed exploring ${cleanTopic}.`
      : `Let's collaborate to bring ${cleanTopic} to life.`,
    description: isInformational
      ? `Open for Questions, Discussion & Recommendations.\n\nThank you for your time and participation.`
      : `We appreciate your engagement and welcome feedback, questions, and collaborative next steps.\n\nLet's connect to drive forward our shared vision and project milestones.`,
    layout: 'title-only',
    visual: 'workspace',
    points: [
      'Q&A & Discussion',
      'Key Takeaways',
      'Stay Connected',
    ],
    imagePrompt: '',
  });

  return slides;
}

