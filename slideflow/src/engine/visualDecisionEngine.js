/**
 * visualDecisionEngine.js
 *
 * Step 5: Visual Decision Engine.
 * Decides whether each slide needs an image, chart, diagram, or no additional visual.
 *
 * - none: Pure text, quotes, numbers, or closing slides. Clears image prompts.
 * - image: Crafts a photorealistic, editorial image prompt for Recraft V4.1.
 * - chart: Formats structured data series (pie, bar, metrics).
 * - diagram: Formats structured diagrams (SWOT 4-quadrant, 5-step roadmap).
 */

const IMAGE_REQUIRED_LAYOUTS = new Set([
  'section-divider',
  'abstract-summary-split',
  'three-metrics-portrait',
  'feature-image-statement',
  'dual-photo-showcase',
  'photo-showcase',
  'introduction-split',
  'problem-statement',
  'solution-statement',
  'product-overview',
  'ui-ux-close-view',
  'team-showcase',
]);

const IMAGE_GENERIC_LAYOUTS = new Set(['title-image', 'image-left', 'image-right']);

export function processVisualDecision(slide) {
  const visualType = slide.visualType || 'none';
  const layoutId = slide.layoutId || '';
  const layout = slide.layout || '';

  // 1. Chart Visuals
  if (
    visualType === 'chart' ||
    layoutId.includes('chart') ||
    layoutId === 'expected-growth' ||
    layoutId === 'bar-chart-statistics' ||
    layoutId === 'traction-metrics' ||
    layoutId === 'kpi-metrics-highlight'
  ) {
    slide.visualType = 'chart';
    slide.needsImage = false;
    slide.imagePrompt = '';
    slide.imageUrl = '';

    if (layoutId === 'investment-pie-chart') {
      const rawSlices = Array.isArray(slide.slices) && slide.slices.length > 0
        ? slide.slices
        : [
            { label: 'Product & Engineering', percentage: 45, amount: '$2.25M' },
            { label: 'Go-to-Market & Sales', percentage: 35, amount: '$1.75M' },
            { label: 'Operations & Legal', percentage: 20, amount: '$1.00M' },
          ];
      slide.chartData = {
        type: 'pie',
        title: slide.title || 'Capital Allocation',
        slices: rawSlices,
      };
    } else if (layoutId === 'expected-growth' || layoutId === 'bar-chart-statistics') {
      const rawChart = slide.chart || {};
      const rawBars = Array.isArray(rawChart.bars) && rawChart.bars.length > 0
        ? rawChart.bars
        : [
            { period: 'Year 1', value: 1.0 },
            { period: 'Year 2', value: 2.8 },
            { period: 'Year 3', value: 6.5 },
            { period: 'Year 4', value: 14.2 },
            { period: 'Year 5', value: 28.0 },
          ];
      slide.chartData = {
        type: 'vertical-bar',
        unit: rawChart.unit || '$M ARR',
        bars: rawBars,
        kpis: Array.isArray(slide.kpis) ? slide.kpis : [{ label: '5-Yr CAGR', value: '130%' }],
      };
    } else if (layoutId === 'traction-metrics' || layoutId === 'kpi-metrics-highlight') {
      const rawMetrics = Array.isArray(slide.metrics) && slide.metrics.length > 0
        ? slide.metrics
        : [
            { primaryStat: '$1.4M', secondaryPercentage: '+142%', label: 'ARR Run-Rate', description: 'Year-over-year revenue expansion' },
            { primaryStat: '98.5%', secondaryPercentage: '4.9/5', label: 'Retention Rate', description: 'Enterprise net revenue retention' },
            { primaryStat: '120k', secondaryPercentage: '+85%', label: 'Active Users', description: 'Monthly platform engagements' },
          ];
      slide.chartData = {
        type: 'metrics',
        metrics: rawMetrics,
      };
    }
    return slide;
  }

  // 2. Diagram Visuals
  if (
    visualType === 'diagram' ||
    layoutId === 'swot-analysis' ||
    layoutId === 'timing-roadmap' ||
    layoutId === 'milestones-timeline' ||
    layoutId === 'roadmap-infographic' ||
    layoutId === 'outcomes-recommendations-tree'
  ) {
    slide.visualType = 'diagram';
    slide.needsImage = false;
    slide.imagePrompt = '';
    slide.imageUrl = '';

    if (layoutId === 'swot-analysis') {
      const rawQuadrants = Array.isArray(slide.quadrants) && slide.quadrants.length === 4
        ? slide.quadrants
        : [
            { letter: 'S', label: 'STRENGTHS', description: 'Proprietary technology and defensible IP moat.' },
            { letter: 'W', label: 'WEAKNESSES', description: 'Early brand awareness in competitive enterprise markets.' },
            { letter: 'O', label: 'OPPORTUNITIES', description: 'Mass adoption of modern digital automation workflows.' },
            { letter: 'T', label: 'THREATS', description: 'Rapid feature imitation by legacy industry incumbents.' },
          ];
      slide.diagramData = {
        type: 'swot',
        quadrants: rawQuadrants,
      };
    } else if (
      layoutId === 'timing-roadmap' ||
      layoutId === 'milestones-timeline' ||
      layoutId === 'roadmap-infographic'
    ) {
      const rawMilestones = Array.isArray(slide.milestones) && slide.milestones.length > 0
        ? slide.milestones
        : [
            { stepNumber: '01', timeframe: 'Q1', title: 'Architecture', description: 'Core infrastructure setup and validation' },
            { stepNumber: '02', timeframe: 'Q2', title: 'Beta Launch', description: 'Private cohort testing and feedback' },
            { stepNumber: '03', timeframe: 'Q3', title: 'GA Release', description: 'Full public rollout and sales expansion' },
            { stepNumber: '04', timeframe: 'Q4', title: 'Ecosystem', description: 'API marketplace and partner integrations' },
            { stepNumber: '05', timeframe: 'Q5', title: 'Scale', description: 'Global compliance and enterprise tier' },
          ];
      slide.diagramData = {
        type: 'roadmap',
        milestones: rawMilestones,
      };
    } else if (layoutId === 'outcomes-recommendations-tree') {
      slide.diagramData = {
        type: 'branching-tree',
        startLabel: slide.startLabel || 'START',
        outcomes: Array.isArray(slide.outcomes) ? slide.outcomes : [],
      };
    }
    return slide;
  }

  // 3. Explicit Image-Backed Template Layouts & Image Content Layouts
  if (
    visualType === 'image' ||
    IMAGE_REQUIRED_LAYOUTS.has(layoutId) ||
    IMAGE_GENERIC_LAYOUTS.has(layout)
  ) {
    slide.visualType = 'image';
    slide.needsImage = true;

    if (!slide.imagePrompt || slide.imagePrompt.trim().length < 10) {
      const context = slide.title || slide.purpose || 'Modern technology concept';
      slide.imagePrompt = `High-end editorial photograph of ${context}, minimalist modern aesthetic, clean architectural composition, premium studio lighting, 8k resolution, cinematic atmosphere, 3:2 aspect ratio`;
    }

    return slide;
  }

  // 4. No Visual (Text-only, Quotes, Big Numbers, Closing, TOC)
  slide.visualType = 'none';
  slide.needsImage = false;
  slide.imagePrompt = '';
  slide.imageUrl = '';
  slide.chartData = null;
  slide.diagramData = null;
  return slide;
}

/**
 * Processes an entire array of slides through the Visual Decision Engine.
 */
export function processAllVisualDecisions(slides) {
  if (!Array.isArray(slides)) return [];
  return slides.map((slide) => processVisualDecision(slide));
}
