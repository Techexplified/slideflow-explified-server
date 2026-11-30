import { useId } from 'react';
import { VisualArtwork } from '../preview/SlideCanvas.jsx';
import {
  detectTemplateKind,
  extractRichItems,
  extractSlideCopy,
  getCuratedSlidePhoto,
  normalizeSlideMetrics,
  parseCardPoint,
  resolveExportPalette,
  resolveFontOption,
} from '../../utils/exportSlideHelpers.js';

function getCleanTag(tag, fallback = '') {
  if (tag === undefined || tag === null) return fallback;
  const trimmed = String(tag).trim();
  return trimmed ? trimmed.toUpperCase() : fallback;
}

function getCardBadgeStyle(palette) {
  return {
    backgroundColor: `#${palette.badgeBg}`,
    color: `#${palette.badgeText}`,
  };
}

function getCardSurfaceStyle(palette, scale = 1, radius = 14) {
  return {
    backgroundColor: `#${palette.card}`,
    border: `1.5px solid #${palette.cardBorder}`,
    color: `#${palette.title}`,
    borderRadius: `${Math.round(radius * Math.max(0.75, scale))}px`,
  };
}

function TagPill({ palette, scale, text, marginBottom = 10 }) {
  if (!text) return null;
  const s = (n) => Math.round(n * scale * 10) / 10;
  return (
    <span
      style={{
        display: 'inline-block',
        backgroundColor: `#${palette.tagBg}`,
        color: `#${palette.tagText}`,
        fontSize: `${Math.max(8.5, s(10.5))}px`,
        fontWeight: 700,
        letterSpacing: '0.04em',
        padding: `${Math.max(2, s(4))}px ${Math.max(8, s(12))}px`,
        borderRadius: '9999px',
        marginBottom: `${Math.max(4, s(marginBottom))}px`,
        lineHeight: 1.25,
        textTransform: 'uppercase',
      }}
    >
      {text}
    </span>
  );
}

function HeaderBlock({
  palette,
  scale,
  copy,
  tag,
  titleText,
  showTag = true,
  centered = false,
  titleSize = 25,
  subSize = 13.5,
  descSize = 11.5,
  bodySize = 11,
  gapBottom = 14,
}) {
  const s = (n) => Math.round(n * scale * 10) / 10;
  return (
    <div
      style={{
        width: '100%',
        textAlign: centered ? 'center' : 'left',
        marginBottom: `${Math.max(6, s(gapBottom))}px`,
      }}
    >
      {showTag && <TagPill palette={palette} scale={scale} text={tag} marginBottom={8} />}
      {titleText && (
        <h2
          style={{
            margin: 0,
            color: `#${palette.title}`,
            fontSize: `${Math.max(15, s(titleSize))}px`,
            fontWeight: 800,
            lineHeight: 1.16,
            letterSpacing: '-0.02em',
            overflowWrap: 'anywhere',
          }}
        >
          {titleText}
        </h2>
      )}
      {copy.subtitle && (
        <p
          style={{
            margin: `${Math.max(3, s(6))}px 0 0 0`,
            color: `#${palette.accentSubtitle}`,
            fontSize: `${Math.max(10, s(subSize))}px`,
            fontWeight: 700,
            lineHeight: 1.32,
            overflowWrap: 'anywhere',
          }}
        >
          {copy.subtitle}
        </p>
      )}
      {copy.description && (
        <p
          style={{
            margin: `${Math.max(3, s(5))}px 0 0 0`,
            color: `#${palette.subtitle}`,
            fontSize: `${Math.max(9.5, s(descSize))}px`,
            fontWeight: 400,
            lineHeight: 1.42,
            whiteSpace: 'pre-line',
            overflowWrap: 'anywhere',
          }}
        >
          {copy.description}
        </p>
      )}
      {copy.body && (
        <p
          style={{
            margin: `${Math.max(3, s(5))}px 0 0 0`,
            color: `#${palette.body || palette.subtitle}`,
            fontSize: `${Math.max(9, s(bodySize))}px`,
            fontWeight: 400,
            lineHeight: 1.42,
            whiteSpace: 'pre-line',
            overflowWrap: 'anywhere',
          }}
        >
          {copy.body}
        </p>
      )}
    </div>
  );
}

/**
 * Full-content 960x540 (captured at 2x = 1920x1080) slide renderer for PDF export.
 * Displays 100% of AI-generated copy (title, subtitle, description, body, caption,
 * questionPrompt, all bullets/cards/tables/plans/subsections/metrics/charts)
 * without line-clamp or array slicing while matching SlideCanvas design templates.
 */
export default function FullExportSlide({
  slide = {},
  allSlides = [],
  theme = 'auto',
  uiMode = 'dark',
  designMatch = true,
  presentationType = 'pitch',
  scale = 1,
}) {
  const gradId = useId();
  const kind = detectTemplateKind(slide, allSlides, presentationType);
  const palette = resolveExportPalette(kind, theme, uiMode, slide?.backgroundColor);
  const isPitchDeck = kind === 'pitch';
  const isCaseStudy = kind === 'case';
  const isClientReview = kind === 'client';

  const s = (n) => Math.round(n * scale * 10) / 10;
  const layout = String(slide.layout || 'title-image').toLowerCase();
  const lid = String(slide.layoutId || '').toLowerCase();
  const cleanTitle = String(slide.title || '').replace(/\n/g, ' ').trim();
  const copy = extractSlideCopy(slide);
  const rawBullets = extractRichItems(slide, []);

  const isPresetVectorOnly = Boolean(
    slide.visualReplaced && !slide.customImageUrl && !slide.imageUrl && !slide.fallbackImageUrl
  );
  const defaultCuratedUrl = getCuratedSlidePhoto(slide.imagePrompt || slide.title || String(slide.id || '1'));
  const resolvedFallbackUrl = isPresetVectorOnly
    ? ''
    : slide.fallbackImageUrl?.startsWith('data:')
    ? slide.fallbackImageUrl
    : slide.fallbackImageUrl || defaultCuratedUrl;

  const hasExplicitDataVisual = Boolean(
    (slide.customImageUrl && String(slide.customImageUrl).trim()) ||
      (slide.imageUrl && String(slide.imageUrl).trim()) ||
      (slide.fallbackImageUrl && String(slide.fallbackImageUrl).trim())
  );

  const stageBackground =
    palette.isMinimal || palette.hasCustomBg || isClientReview
      ? `#${palette.background}`
      : `linear-gradient(135deg, #${palette.background} 0%, #${palette.backgroundEnd || palette.background} 100%)`;

  const renderTagPill = (text, marginBottom = 10) => (
    <TagPill palette={palette} scale={scale} text={text} marginBottom={marginBottom} />
  );

  const renderHeaderBlock = (props) => (
    <HeaderBlock palette={palette} scale={scale} copy={copy} titleText={cleanTitle} {...props} />
  );

  const renderBulletRows = (items, badgeMode = 'dot') => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: `${Math.max(4, s(8))}px`, width: '100%' }}>
      {items.map((item, idx) => {
        const parsed = parseCardPoint(item);
        const titleStr = parsed.title || String(item || '');
        return (
          <div
            key={idx}
            style={{
              ...getCardSurfaceStyle(palette, scale, 11),
              padding: `${Math.max(5, s(8))}px ${Math.max(8, s(12))}px`,
              display: 'flex',
              alignItems: parsed.detail ? 'flex-start' : 'center',
              gap: `${Math.max(6, s(10))}px`,
            }}
          >
            {badgeMode === 'check' || badgeMode === 'number' ? (
              <span
                style={{
                  ...getCardBadgeStyle(palette),
                  width: `${Math.max(16, s(20))}px`,
                  height: `${Math.max(16, s(20))}px`,
                  borderRadius: '9999px',
                  fontSize: `${Math.max(8.5, s(10.5))}px`,
                  fontWeight: 800,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  marginTop: parsed.detail ? '2px' : 0,
                }}
              >
                {badgeMode === 'check' ? '✓' : idx + 1}
              </span>
            ) : (
              <span
                style={{
                  width: `${Math.max(7, s(9))}px`,
                  height: `${Math.max(7, s(9))}px`,
                  borderRadius: '9999px',
                  backgroundColor: `#${palette.accent}`,
                  flexShrink: 0,
                  marginTop: parsed.detail ? '4px' : 0,
                }}
              />
            )}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  fontSize: `${Math.max(9.5, s(11.5))}px`,
                  fontWeight: 700,
                  lineHeight: 1.32,
                  color: `#${palette.title}`,
                  overflowWrap: 'anywhere',
                }}
              >
                {titleStr}
              </div>
              {parsed.detail && (
                <div
                  style={{
                    marginTop: `${Math.max(1, s(2))}px`,
                    fontSize: `${Math.max(8.5, s(10.5))}px`,
                    lineHeight: 1.38,
                    color: `#${palette.subtitle}`,
                    overflowWrap: 'anywhere',
                  }}
                >
                  {parsed.detail}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );

  const renderContent = () => {
    // 1. Cover Title Slide
    if (lid === 'cover-title' || layout === 'cover') {
      if (isClientReview) {
        return (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: `${s(32)}px`, width: '100%' }}>
            <div style={{ width: '61%', minWidth: 0 }}>
              {copy.subtitle && (
                <p
                  style={{
                    margin: `0 0 ${s(10)}px 0`,
                    color: `#${palette.accentSubtitle}`,
                    fontSize: `${Math.max(11, s(13.5))}px`,
                    fontWeight: 700,
                    letterSpacing: '0.06em',
                    textTransform: 'uppercase',
                    overflowWrap: 'anywhere',
                  }}
                >
                  {copy.subtitle}
                </p>
              )}
              <h1
                style={{
                  margin: 0,
                  color: `#${palette.coverTitle}`,
                  fontSize: `${Math.max(22, s(38))}px`,
                  fontWeight: 900,
                  lineHeight: 1.12,
                  letterSpacing: '-0.025em',
                  overflowWrap: 'anywhere',
                }}
              >
                {cleanTitle || 'Client Review'}
              </h1>
              {copy.description && (
                <p
                  style={{
                    margin: `${s(12)}px 0 0 0`,
                    color: `#${palette.subtitle}`,
                    fontSize: `${Math.max(10.5, s(13))}px`,
                    lineHeight: 1.45,
                    whiteSpace: 'pre-line',
                    overflowWrap: 'anywhere',
                  }}
                >
                  {copy.description}
                </p>
              )}
              {copy.body && (
                <p
                  style={{
                    margin: `${s(8)}px 0 0 0`,
                    color: `#${palette.body || palette.subtitle}`,
                    fontSize: `${Math.max(10, s(12))}px`,
                    lineHeight: 1.45,
                    whiteSpace: 'pre-line',
                    overflowWrap: 'anywhere',
                  }}
                >
                  {copy.body}
                </p>
              )}
            </div>
            <div
              style={{
                width: '35%',
                ...getCardSurfaceStyle(palette, scale, 16),
                padding: `${s(18)}px`,
                display: 'flex',
                flexDirection: 'column',
                gap: `${s(12)}px`,
                boxShadow: '0 8px 20px rgba(0,0,0,0.1)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: `${s(8)}px`, borderBottom: `1px solid #${palette.cardBorder}` }}>
                <span style={{ fontSize: `${s(11)}px`, fontWeight: 900, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Executive Summary</span>
                <span style={{ width: '9px', height: '9px', borderRadius: '9999px', backgroundColor: '#10B981' }} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: `${s(10)}px` }}>
                <div style={{ backgroundColor: palette.isDark ? '#3B337A' : '#E5E0FE', border: `1px solid #${palette.cardBorder}`, borderRadius: '10px', padding: `${s(10)}px` }}>
                  <div style={{ fontSize: `${s(11)}px`, fontWeight: 700 }}>Focus</div>
                  <div style={{ fontSize: `${s(10)}px`, color: `#${palette.subtitle}`, marginTop: '2px' }}>Strategic</div>
                </div>
                <div style={{ backgroundColor: palette.isDark ? '#3B337A' : '#FEF4A4', border: `1px solid #${palette.cardBorder}`, borderRadius: '10px', padding: `${s(10)}px` }}>
                  <div style={{ fontSize: `${s(11)}px`, fontWeight: 700 }}>Status</div>
                  <div style={{ fontSize: `${s(10)}px`, color: `#${palette.subtitle}`, marginTop: '2px' }}>Active</div>
                </div>
              </div>
              <div style={{ backgroundColor: palette.isDark ? '#3B337A' : '#FFFFFF', border: `1px solid #${palette.cardBorder}`, borderRadius: '10px', padding: `${s(10)}px ${s(12)}px`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: `${s(11)}px`, fontWeight: 700 }}>Priority</span>
                <span style={{ fontSize: `${s(11.5)}px`, fontWeight: 900 }}>Top Tier</span>
              </div>
            </div>
          </div>
        );
      }

      const coverTag = !isPitchDeck && !isCaseStudy ? getCleanTag(slide.tag) : '';
      return (
        <div
          style={{
            width: '100%',
            padding: isPitchDeck ? `0 ${s(90)}px 0 ${s(24)}px` : `0 ${s(40)}px`,
            textAlign: isPitchDeck ? 'left' : 'center',
          }}
        >
          {coverTag && renderTagPill(coverTag, 14)}
          <h1
            style={{
              margin: 0,
              color: `#${palette.coverTitle}`,
              fontSize: `${Math.max(22, s(isPitchDeck ? 42 : isCaseStudy ? 36 : 40))}px`,
              fontWeight: 900,
              lineHeight: 1.13,
              letterSpacing: '-0.02em',
              textTransform: isCaseStudy ? 'uppercase' : 'none',
              overflowWrap: 'anywhere',
            }}
          >
            {cleanTitle || 'Presentation'}
          </h1>
          {copy.subtitle && (
            <p
              style={{
                margin: `${s(12)}px ${isPitchDeck ? '0' : 'auto'} 0`,
                maxWidth: isPitchDeck ? '88%' : '84%',
                color: `#${palette.accentSubtitle}`,
                fontSize: `${Math.max(12, s(17.5))}px`,
                fontWeight: 700,
                lineHeight: 1.35,
                overflowWrap: 'anywhere',
              }}
            >
              {copy.subtitle}
            </p>
          )}
          {copy.description && (
            <p
              style={{
                margin: `${s(10)}px ${isPitchDeck ? '0' : 'auto'} 0`,
                maxWidth: isPitchDeck ? '90%' : '84%',
                color: `#${palette.subtitle}`,
                fontSize: `${Math.max(10.5, s(13.5))}px`,
                lineHeight: 1.45,
                whiteSpace: 'pre-line',
                overflowWrap: 'anywhere',
              }}
            >
              {copy.description}
            </p>
          )}
          {copy.body && (
            <p
              style={{
                margin: `${s(8)}px ${isPitchDeck ? '0' : 'auto'} 0`,
                maxWidth: isPitchDeck ? '90%' : '84%',
                color: `#${palette.body || palette.subtitle}`,
                fontSize: `${Math.max(10, s(12.5))}px`,
                lineHeight: 1.45,
                whiteSpace: 'pre-line',
                overflowWrap: 'anywhere',
              }}
            >
              {copy.body}
            </p>
          )}
        </div>
      );
    }

    // 2. Closing / Thank You
    if (
      lid === 'closing-thanks' ||
      layout === 'closing' ||
      getCleanTag(slide.tag) === 'THANK YOU' ||
      /thank\s*you/i.test(cleanTitle)
    ) {
      const closingTag = isClientReview ? '' : getCleanTag(slide.tag, 'THANK YOU');
      const contacts =
        isClientReview || slide.email || slide.phone || slide.website
          ? [
              { icon: '✉', text: slide.email || (isClientReview ? 'team@project.com' : '') },
              { icon: '☎', text: slide.phone || (isClientReview ? '+1 555 0192' : '') },
              { icon: '🌐', text: slide.website || (isClientReview ? 'yourwebsite.com' : '') },
            ].filter((c) => Boolean(c.text))
          : [];

      return (
        <div style={{ width: '100%', textAlign: 'center', padding: `0 ${s(40)}px` }}>
          {closingTag && renderTagPill(closingTag, 14)}
          <h1
            style={{
              margin: 0,
              color: `#${isClientReview ? palette.coverTitle : palette.accent}`,
              fontSize: `${Math.max(26, s(46))}px`,
              fontWeight: 900,
              lineHeight: 1.1,
              overflowWrap: 'anywhere',
            }}
          >
            {cleanTitle || (isClientReview ? 'Thanks!' : 'THANK YOU')}
          </h1>
          {copy.subtitle && (
            <p
              style={{
                margin: `${s(12)}px auto 0`,
                maxWidth: '84%',
                color: `#${palette.accentSubtitle}`,
                fontSize: `${Math.max(12, s(17))}px`,
                fontWeight: 700,
                lineHeight: 1.35,
              }}
            >
              {copy.subtitle}
            </p>
          )}
          {copy.questionPrompt && copy.questionPrompt !== copy.subtitle && (
            <p
              style={{
                margin: `${s(10)}px auto 0`,
                maxWidth: '82%',
                color: `#${palette.title}`,
                fontSize: `${Math.max(11, s(14.5))}px`,
                fontWeight: 700,
                lineHeight: 1.38,
              }}
            >
              {copy.questionPrompt}
            </p>
          )}
          {copy.description && (
            <p
              style={{
                margin: `${s(10)}px auto 0`,
                maxWidth: '82%',
                color: `#${palette.subtitle}`,
                fontSize: `${Math.max(10.5, s(13))}px`,
                lineHeight: 1.45,
                whiteSpace: 'pre-line',
              }}
            >
              {copy.description}
            </p>
          )}
          {copy.body && (
            <p
              style={{
                margin: `${s(8)}px auto 0`,
                maxWidth: '82%',
                color: `#${palette.body || palette.subtitle}`,
                fontSize: `${Math.max(10, s(12.5))}px`,
                lineHeight: 1.45,
                whiteSpace: 'pre-line',
              }}
            >
              {copy.body}
            </p>
          )}
          {contacts.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: `${s(16)}px`, marginTop: `${s(20)}px` }}>
              {contacts.map((c, idx) => (
                <div
                  key={idx}
                  style={{
                    ...getCardSurfaceStyle(palette, scale, 999),
                    padding: `${s(7)}px ${s(16)}px`,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: `${s(8)}px`,
                    fontSize: `${Math.max(10, s(11.5))}px`,
                    fontWeight: 700,
                  }}
                >
                  <span style={{ color: `#${palette.accent}` }}>{c.icon}</span>
                  <span>{c.text}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    // 3. Cohort Data Table (`columnHeaders` + `rows`)
    if (
      (Array.isArray(slide.columnHeaders) && slide.columnHeaders.length > 0 && Array.isArray(slide.rows) && slide.rows.length > 0) ||
      lid === 'cohort-data-table'
    ) {
      const headers = ['Group', ...(slide.columnHeaders || ['Category', 'Value', 'Notes'])];
      const rowsData = slide.rows || [];
      return (
        <div style={{ width: '100%' }}>
          {renderHeaderBlock({ tag: getCleanTag(slide.tag, 'DATA SUMMARY'), titleSize: 24, gapBottom: 12 })}
          <div style={{ borderRadius: '12px', overflow: 'hidden', border: `1.5px solid #${palette.cardBorder}` }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
              <thead>
                <tr style={{ backgroundColor: `#${palette.badgeBg}`, color: `#${palette.badgeText}` }}>
                  {headers.map((hd, hIdx) => (
                    <th
                      key={hIdx}
                      style={{
                        textAlign: 'left',
                        padding: `${Math.max(5, s(9))}px ${Math.max(7, s(12))}px`,
                        fontSize: `${Math.max(9.5, s(11.5))}px`,
                        fontWeight: 800,
                        overflowWrap: 'anywhere',
                      }}
                    >
                      {String(hd)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rowsData.map((r, rIdx) => {
                  const cells = Array.isArray(r.cells) ? r.cells : [];
                  return (
                    <tr
                      key={rIdx}
                      style={{
                        backgroundColor: rIdx % 2 === 0 ? `#${palette.card}` : `#${palette.pillBg}`,
                        borderTop: `1px solid #${palette.cardBorder}`,
                      }}
                    >
                      <td
                        style={{
                          padding: `${Math.max(5, s(8))}px ${Math.max(7, s(12))}px`,
                          fontSize: `${Math.max(9, s(11))}px`,
                          fontWeight: 700,
                          color: `#${palette.title}`,
                          overflowWrap: 'anywhere',
                        }}
                      >
                        {String(r.rowLabel || `Row ${rIdx + 1}`)}
                      </td>
                      {(slide.columnHeaders || []).map((_, cIdx) => (
                        <td
                          key={cIdx}
                          style={{
                            padding: `${Math.max(5, s(8))}px ${Math.max(7, s(12))}px`,
                            fontSize: `${Math.max(9, s(11))}px`,
                            color: `#${palette.subtitle}`,
                            overflowWrap: 'anywhere',
                          }}
                        >
                          {String(cells[cIdx] ?? '')}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      );
    }

    // 4. Pricing / Tier Plans (`slide.plans`)
    if (Array.isArray(slide.plans) && slide.plans.length > 0) {
      const plans = slide.plans;
      const cols = Math.min(plans.length, 3);
      return (
        <div style={{ width: '100%' }}>
          {renderHeaderBlock({ tag: getCleanTag(slide.tag, 'PLANS'), titleSize: 24, gapBottom: 12 })}
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap: `${s(14)}px` }}>
            {plans.map((p, pIdx) => (
              <div key={pIdx} style={{ ...getCardSurfaceStyle(palette, scale, 14), padding: `${Math.max(8, s(14))}px`, display: 'flex', flexDirection: 'column', gap: `${s(8)}px` }}>
                <div style={{ fontSize: `${Math.max(11, s(14))}px`, fontWeight: 800, color: `#${palette.title}` }}>{p.tierName || `Plan ${pIdx + 1}`}</div>
                <div style={{ fontSize: `${Math.max(15, s(21))}px`, fontWeight: 900, color: `#${palette.accent}` }}>{`${p.price || ''}${p.billingCycle || ''}`}</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: `${s(4)}px` }}>
                  {(p.features || []).map((f, fIdx) => (
                    <div key={fIdx} style={{ fontSize: `${Math.max(9, s(11))}px`, lineHeight: 1.38, color: `#${palette.subtitle}`, overflowWrap: 'anywhere' }}>
                      • {String(f)}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    // 5. Narrative Subsections (`slide.subsections`)
    if (Array.isArray(slide.subsections) && slide.subsections.length > 0 && lid !== 'table-of-contents') {
      const subs = slide.subsections;
      const cols = subs.length <= 2 ? subs.length : Math.min(subs.length, 3);
      return (
        <div style={{ width: '100%' }}>
          {renderHeaderBlock({ tag: getCleanTag(slide.tag, 'DISCUSSION'), titleSize: 24, gapBottom: 12 })}
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap: `${s(14)}px` }}>
            {subs.map((sub, sIdx) => (
              <div key={sIdx} style={{ ...getCardSurfaceStyle(palette, scale, 14), padding: `${Math.max(8, s(14))}px`, display: 'flex', flexDirection: 'column', gap: `${s(6)}px` }}>
                <div style={{ fontSize: `${Math.max(11, s(13.5))}px`, fontWeight: 800, color: `#${palette.accentSubtitle}`, overflowWrap: 'anywhere' }}>
                  {sub.subheading || `Section ${sIdx + 1}`}
                </div>
                {(sub.bullets || []).map((b, bIdx) => (
                  <div key={bIdx} style={{ fontSize: `${Math.max(9, s(11))}px`, lineHeight: 1.4, color: `#${palette.title}`, overflowWrap: 'anywhere' }}>
                    • {String(b)}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      );
    }

    // 6. Table of Contents / Agenda
    if (lid === 'table-of-contents' || lid === 'agenda' || getCleanTag(slide.tag) === 'AGENDA') {
      const sections =
        rawBullets.length > 0
          ? rawBullets
          : ['Executive Summary & Overview', 'Core Framework & Strategy', 'Key Analysis & Metrics', 'Outcomes & Next Steps'];

      if (isClientReview) {
        return (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: `${s(24)}px`, width: '100%' }}>
            <div style={{ width: '58%', minWidth: 0 }}>
              {renderHeaderBlock({ showTag: false, titleText: cleanTitle || 'Table of contents', titleSize: 25, gapBottom: 12 })}
              {renderBulletRows(sections, 'number')}
            </div>
            <div style={{ width: '38%', ...getCardSurfaceStyle(palette, scale, 16), padding: `${s(16)}px`, display: 'flex', flexDirection: 'column', gap: `${s(10)}px` }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: `1px solid #${palette.cardBorder}`, paddingBottom: `${s(8)}px` }}>
                <span style={{ fontSize: `${s(11.5)}px`, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Agenda Topics</span>
                <span style={{ fontSize: `${s(9.5)}px`, fontWeight: 700, color: '#A694FF', backgroundColor: '#1E1B4B', padding: '2px 8px', borderRadius: '6px' }}>Guide</span>
              </div>
              {[
                { part: 'Part 01', label: 'Foundation', bg: palette.isDark ? '#3B337A' : '#E5E0FE', valColor: `#${palette.subtitle}` },
                { part: 'Part 02', label: 'Analysis', bg: palette.isDark ? '#3B337A' : '#FEF4A4', valColor: `#${palette.subtitle}` },
                { part: 'Part 03', label: 'Outcomes', bg: palette.isDark ? '#3B337A' : '#DCFCE7', valColor: palette.isDark ? '#6EE7B7' : '#047857' },
              ].map((item, idx) => (
                <div key={idx} style={{ backgroundColor: item.bg, border: `1px solid #${palette.cardBorder}`, borderRadius: '10px', padding: `${s(10)}px ${s(12)}px`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: `${s(11.5)}px`, fontWeight: 700 }}>{item.part}</span>
                  <span style={{ fontSize: `${s(11)}px`, fontWeight: 700, color: item.valColor }}>{item.label}</span>
                </div>
              ))}
            </div>
          </div>
        );
      }

      return (
        <div style={{ width: '100%' }}>
          {renderHeaderBlock({ tag: getCleanTag(slide.tag, 'AGENDA'), titleText: cleanTitle || 'Table of Contents', titleSize: 25, gapBottom: 14 })}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: `${s(12)}px` }}>
            {sections.map((sec, idx) => {
              const data = parseCardPoint(sec);
              return (
                <div key={idx} style={{ ...getCardSurfaceStyle(palette, scale, 13), padding: `${Math.max(8, s(13))}px`, display: 'flex', alignItems: 'flex-start', gap: `${s(12)}px` }}>
                  <span style={{ ...getCardBadgeStyle(palette), width: `${Math.max(24, s(32))}px`, height: `${Math.max(24, s(32))}px`, borderRadius: '8px', fontSize: `${Math.max(10, s(12.5))}px`, fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    0{idx + 1}
                  </span>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: `${Math.max(10.5, s(13))}px`, fontWeight: 700, color: `#${palette.title}`, lineHeight: 1.3, overflowWrap: 'anywhere' }}>{data.title}</div>
                    {data.detail && <div style={{ marginTop: '3px', fontSize: `${Math.max(9.5, s(11))}px`, color: `#${palette.subtitle}`, lineHeight: 1.38, overflowWrap: 'anywhere' }}>{data.detail}</div>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    // 7. Section Divider
    if (lid === 'section-divider') {
      return (
        <div style={{ width: '100%', textAlign: 'center', padding: `0 ${s(40)}px` }}>
          <div style={{ fontSize: `${Math.max(36, s(64))}px`, fontWeight: 900, color: `#${palette.accent}`, lineHeight: 1 }}>
            {slide.sectionNumber || '01'}
          </div>
          {renderHeaderBlock({ showTag: false, centered: true, titleSize: 32, subSize: 16, descSize: 13, bodySize: 12, gapBottom: 0 })}
        </div>
      );
    }

    // 8. Quote Highlight
    if (lid === 'quote-highlight' || layout === 'quote') {
      const cleanQuote = (slide.quote || '').trim();
      const contentQuote = !cleanQuote && slide.content?.type === 'quote' && Array.isArray(slide.content.items) && slide.content.items[0] ? String(slide.content.items[0]).trim() : '';
      const quoteBody = cleanQuote || contentQuote || copy.subtitle || copy.description || cleanTitle;
      const authorParts = [slide.author, slide.authorRole].map((v) => (v ? String(v).trim() : '')).filter(Boolean);
      const clientAttr = authorParts.length > 0 ? `— ${authorParts.join(', ')}` : '— Key Perspective';
      const defaultAttr = slide.author ? `— ${slide.author}` : slide.authorRole ? `— ${slide.authorRole}` : cleanTitle || getCleanTag(slide.tag, 'TESTIMONIAL');

      if (isClientReview) {
        return (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: `${s(28)}px`, width: '100%' }}>
            <div style={{ width: '60%', minWidth: 0 }}>
              <div style={{ fontSize: `${s(48)}px`, lineHeight: 0.85, fontWeight: 900, color: `#${palette.accent}` }}>“</div>
              <p style={{ margin: `${s(6)}px 0 0 0`, fontSize: `${Math.max(15, s(22))}px`, fontWeight: 800, lineHeight: 1.32, color: `#${palette.title}`, overflowWrap: 'anywhere' }}>
                {quoteBody}
              </p>
              <div style={{ marginTop: `${s(14)}px`, fontSize: `${Math.max(11, s(13.5))}px`, fontWeight: 700, color: `#${palette.subtitle}` }}>
                {clientAttr}
              </div>
            </div>
            <div style={{ width: '36%', ...getCardSurfaceStyle(palette, scale, 16), padding: `${s(18)}px`, display: 'flex', flexDirection: 'column', gap: `${s(10)}px` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: `1px solid #${palette.cardBorder}`, paddingBottom: `${s(8)}px` }}>
                <span style={{ fontSize: `${s(11)}px`, fontWeight: 900, textTransform: 'uppercase' }}>Key Perspective</span>
                <span>💬</span>
              </div>
              <p style={{ margin: 0, fontSize: `${Math.max(9.5, s(11.5))}px`, lineHeight: 1.45, color: `#${palette.subtitle}` }}>
                {copy.description || copy.body || 'Authoritative perspective and verified evaluation from key stakeholders.'}
              </p>
              <div style={{ fontSize: `${s(11)}px`, fontWeight: 800, color: `#${palette.accent}`, textAlign: 'right' }}>Endorsed</div>
            </div>
          </div>
        );
      }

      return (
        <div style={{ width: '100%', textAlign: 'center', padding: `0 ${s(40)}px` }}>
          <div style={{ fontSize: `${s(50)}px`, lineHeight: 0.9, fontWeight: 900, color: `#${palette.accent}` }}>“</div>
          <h2 style={{ margin: `${s(8)}px auto 0`, maxWidth: '90%', fontSize: `${Math.max(15, s(23))}px`, fontWeight: 800, lineHeight: 1.32, color: `#${palette.title}`, overflowWrap: 'anywhere' }}>
            {quoteBody}
          </h2>
          <div style={{ marginTop: `${s(14)}px` }}>
            {renderTagPill(defaultAttr.toUpperCase(), 6)}
          </div>
          {slide.author && slide.authorRole && (
            <p style={{ margin: `${s(4)}px auto 0`, fontSize: `${Math.max(10, s(12.5))}px`, color: `#${palette.subtitle}` }}>{slide.authorRole}</p>
          )}
          {copy.description && copy.description !== quoteBody && (
            <p style={{ margin: `${s(8)}px auto 0`, maxWidth: '82%', fontSize: `${Math.max(9.5, s(11.5))}px`, color: `#${palette.subtitle}`, lineHeight: 1.42 }}>
              {copy.description}
            </p>
          )}
        </div>
      );
    }

    // 9. Outcomes & Recommendations Tree
    const outcomesList =
      (Array.isArray(slide.outcomes) && slide.outcomes.length > 0 && slide.outcomes) ||
      (Array.isArray(slide.diagramData?.outcomes) && slide.diagramData.outcomes.length > 0 && slide.diagramData.outcomes) ||
      null;
    if (lid === 'outcomes-recommendations-tree' && outcomesList) {
      const cols = Math.min(outcomesList.length, 3);
      return (
        <div style={{ width: '100%' }}>
          {renderHeaderBlock({ tag: getCleanTag(slide.tag, 'RECOMMENDATIONS'), titleSize: 24, gapBottom: 12 })}
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap: `${s(12)}px` }}>
            {outcomesList.map((o, oIdx) => (
              <div key={oIdx} style={{ ...getCardSurfaceStyle(palette, scale, 14), padding: `${Math.max(8, s(13))}px`, display: 'flex', flexDirection: 'column', gap: `${s(8)}px` }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: `${s(8)}px` }}>
                  <span style={{ ...getCardBadgeStyle(palette), width: `${Math.max(20, s(25))}px`, height: `${Math.max(20, s(25))}px`, borderRadius: '9999px', fontSize: `${Math.max(9, s(11))}px`, fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    {o.index || oIdx + 1}
                  </span>
                  <span style={{ fontSize: `${Math.max(10.5, s(12.5))}px`, fontWeight: 800, color: `#${palette.title}`, overflowWrap: 'anywhere' }}>
                    {o.outcomeTitle || `Scenario ${oIdx + 1}`}
                  </span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: `${s(4)}px` }}>
                  {(o.recommendations || []).map((rec, rIdx) => {
                    const txt = typeof rec === 'string' ? rec : rec?.text || '';
                    if (!txt) return null;
                    return (
                      <div key={rIdx} style={{ fontSize: `${Math.max(9, s(11))}px`, lineHeight: 1.38, color: `#${palette.subtitle}`, overflowWrap: 'anywhere' }}>
                        • {txt}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    // 10. Traction Metrics / KPI Cards / Three-Metrics-Portrait
    const isMetricsLayout =
      lid === 'traction-metrics' ||
      lid === 'kpi-metrics-highlight' ||
      lid === 'three-metrics-portrait' ||
      slide.chartData?.type === 'metrics' ||
      (Array.isArray(slide.metrics) && slide.metrics.length > 0);

    if (isMetricsLayout) {
      const metrics = normalizeSlideMetrics(slide, null);

      if (lid === 'three-metrics-portrait' && hasExplicitDataVisual) {
        return (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: `${s(24)}px`, width: '100%' }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              {renderHeaderBlock({
                tag: getCleanTag(slide.tag, isCaseStudy ? 'CLINICAL METRICS' : 'TRACTION'),
                titleSize: 22,
                subSize: 12,
                descSize: 10.5,
                bodySize: 10,
                gapBottom: 10,
              })}
              <div style={{ display: 'flex', flexDirection: 'column', gap: `${s(8)}px` }}>
                {metrics.map((m, mIdx) => (
                  <div key={mIdx} style={{ ...getCardSurfaceStyle(palette, scale, 12), padding: `${Math.max(6, s(10))}px ${Math.max(8, s(14))}px`, display: 'flex', alignItems: 'center', gap: `${s(14)}px` }}>
                    <span style={{ fontSize: `${Math.max(15, s(21))}px`, fontWeight: 900, color: `#${palette.accent}`, flexShrink: 0, minWidth: `${s(70)}px` }}>
                      {m.primaryStat || `#${mIdx + 1}`}
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: `${Math.max(10, s(12))}px`, fontWeight: 700, color: `#${palette.title}`, overflowWrap: 'anywhere' }}>{m.label}</div>
                      {m.description && <div style={{ fontSize: `${Math.max(8.5, s(10))}px`, color: `#${palette.subtitle}`, lineHeight: 1.34, marginTop: '2px', overflowWrap: 'anywhere' }}>{m.description}</div>}
                    </div>
                    {m.secondaryPercentage && (
                      <span style={{ backgroundColor: `#${palette.deltaBg}`, border: `1px solid #${palette.deltaBorder}`, color: `#${palette.deltaText}`, borderRadius: '9999px', padding: '2px 9px', fontSize: `${Math.max(8.5, s(9.5))}px`, fontWeight: 700, flexShrink: 0 }}>
                        {m.secondaryPercentage}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
            <div style={{ width: `${Math.round(290 * Math.max(0.75, scale))}px`, height: `${Math.round(350 * Math.max(0.7, scale))}px`, flexShrink: 0 }}>
              <VisualArtwork
                visual={slide.visual}
                customImageUrl={slide.customImageUrl}
                imageUrl={slide.imageUrl}
                fallbackImageUrl={resolvedFallbackUrl}
                disableExternalFallback
              />
            </div>
          </div>
        );
      }

      const cols = metrics.length === 1 ? 1 : metrics.length === 2 || metrics.length === 4 ? 2 : 3;
      return (
        <div style={{ width: '100%' }}>
          {renderHeaderBlock({
            tag: getCleanTag(slide.tag, isCaseStudy ? 'CLINICAL METRICS' : isClientReview ? 'METRICS' : 'TRACTION'),
            titleSize: 24,
            gapBottom: 12,
          })}
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap: `${s(12)}px` }}>
            {metrics.map((m, mIdx) => (
              <div key={mIdx} style={{ ...getCardSurfaceStyle(palette, scale, 14), padding: `${Math.max(8, s(14))}px`, display: 'flex', flexDirection: 'column', gap: `${s(6)}px` }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: `${s(8)}px`, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: `${Math.max(18, s(metrics.length > 3 ? 23 : 28))}px`, fontWeight: 900, color: `#${palette.accent}`, lineHeight: 1.05 }}>
                    {m.primaryStat || `#${mIdx + 1}`}
                  </span>
                  {m.secondaryPercentage && (
                    <span style={{ backgroundColor: `#${palette.deltaBg}`, border: `1px solid #${palette.deltaBorder}`, color: `#${palette.deltaText}`, borderRadius: '9999px', padding: '2px 9px', fontSize: `${Math.max(8.5, s(9.5))}px`, fontWeight: 700 }}>
                      {m.secondaryPercentage}
                    </span>
                  )}
                </div>
                <div style={{ fontSize: `${Math.max(10, s(12.5))}px`, fontWeight: 700, color: `#${palette.title}`, overflowWrap: 'anywhere' }}>{m.label}</div>
                {m.description && <div style={{ fontSize: `${Math.max(9, s(10.5))}px`, color: `#${palette.subtitle}`, lineHeight: 1.38, overflowWrap: 'anywhere' }}>{m.description}</div>}
              </div>
            ))}
          </div>
        </div>
      );
    }

    // 11. Single Big Number / Percentage Highlight
    if (
      lid === 'single-percentage-highlight' ||
      lid === 'big-number-highlight' ||
      Boolean(slide.percentage) ||
      (Boolean(slide.number) && !lid.includes('timing'))
    ) {
      const statVal = slide.percentage || slide.number || '88.5%';
      const statLabel = slide.label || (isCaseStudy ? 'Clinical Primary Outcome' : 'Key Performance Driver');
      return (
        <div style={{ width: '100%', textAlign: 'center', padding: `0 ${s(40)}px` }}>
          {renderTagPill(getCleanTag(slide.tag, isCaseStudy ? 'CLINICAL BENCHMARK' : 'KEY METRIC'), 10)}
          <div style={{ fontSize: `${Math.max(34, s(64))}px`, fontWeight: 900, color: `#${palette.accent}`, lineHeight: 1.02 }}>
            {String(statVal)}
          </div>
          <div style={{ marginTop: `${s(6)}px`, fontSize: `${Math.max(10.5, s(14))}px`, fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: `#${palette.title}` }}>
            {String(statLabel)}
          </div>
          <div style={{ marginTop: `${s(10)}px` }}>
            {renderHeaderBlock({ showTag: false, centered: true, titleSize: 24, subSize: 14, descSize: 12, bodySize: 11.5, gapBottom: 0 })}
          </div>
        </div>
      );
    }

    // 12. Expected Growth / Vertical Bar Chart
    if (
      lid === 'expected-growth' ||
      lid === 'bar-chart-statistics' ||
      slide.chartData?.type === 'vertical-bar' ||
      slide.chart?.bars
    ) {
      const bars = slide.chartData?.bars || slide.chart?.bars || [
        { period: '2024', value: 1.2 },
        { period: '2025', value: 3.5 },
        { period: '2026', value: 7.8 },
        { period: '2027', value: 15.0 },
        { period: '2028', value: 28.5 },
      ];
      const maxVal = Math.max(...bars.map((b) => Number(b.value) || 0), 1);
      const kpis = slide.kpis || slide.chartData?.kpis || [];
      const unitLabel = slide.chart?.unit || slide.chartData?.unit || '';

      return (
        <div style={{ width: '100%' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: `${s(16)}px` }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              {renderHeaderBlock({ tag: getCleanTag(slide.tag, isCaseStudy ? 'STATISTICS' : 'GROWTH'), titleSize: 24, gapBottom: 12 })}
            </div>
            {kpis.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: `${s(8)}px`, maxWidth: '38%', justifyContent: 'flex-end' }}>
                {kpis.map((kpi, kIdx) => (
                  <div key={kIdx} style={{ ...getCardSurfaceStyle(palette, scale, 8), padding: `${s(6)}px ${s(10)}px`, fontSize: `${Math.max(9.5, s(11))}px`, fontWeight: 700 }}>
                    {kpi.label}: {kpi.value}
                  </div>
                ))}
              </div>
            )}
          </div>
          <div style={{ ...getCardSurfaceStyle(palette, scale, 16), padding: `${s(16)}px ${s(22)}px` }}>
            {unitLabel && <div style={{ fontSize: `${s(10)}px`, color: `#${palette.subtitle}`, marginBottom: `${s(6)}px` }}>{unitLabel}</div>}
            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: `${s(18)}px`, height: `${Math.round(210 * Math.max(0.7, scale))}px` }}>
              {bars.map((bar, bIdx) => {
                const val = Number(bar.value) || 0;
                const pct = Math.max(14, Math.round((val / maxVal) * 76));
                return (
                  <div key={bIdx} style={{ flex: 1, height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', gap: '5px' }}>
                    <span style={{ fontSize: `${Math.max(9.5, s(11))}px`, fontWeight: 700, color: `#${palette.subtitle}` }}>{val}</span>
                    <div
                      style={{
                        width: '100%',
                        maxWidth: '72px',
                        height: `${pct}%`,
                        borderRadius: '8px 8px 3px 3px',
                        background: `linear-gradient(180deg, #${palette.accentSecondary} 0%, #${palette.accent} 100%)`,
                      }}
                    />
                    <span style={{ fontSize: `${Math.max(9.5, s(11))}px`, fontWeight: 700, color: `#${palette.title}`, textAlign: 'center', overflowWrap: 'anywhere' }}>
                      {bar.period || bar.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      );
    }

    // 13. Investment Pie / Slices
    if (lid === 'investment-pie-chart' || slide.chartData?.type === 'pie' || (Array.isArray(slide.slices) && slide.slices.length > 0)) {
      const slices = slide.slices || slide.chartData?.slices || [
        { label: 'Engineering', percentage: 50, amount: '$2.5M' },
        { label: 'Growth', percentage: 30, amount: '$1.5M' },
        { label: 'Operations', percentage: 20, amount: '$1.0M' },
      ];
      const cols = Math.min(slices.length, 4);
      return (
        <div style={{ width: '100%' }}>
          {renderHeaderBlock({ tag: getCleanTag(slide.tag, 'INVESTMENT'), titleSize: 24, gapBottom: 12 })}
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap: `${s(12)}px` }}>
            {slices.map((slice, sIdx) => (
              <div key={sIdx} style={{ ...getCardSurfaceStyle(palette, scale, 14), padding: `${Math.max(10, s(16))}px`, display: 'flex', flexDirection: 'column', gap: `${s(6)}px` }}>
                <div style={{ fontSize: `${Math.max(20, s(32))}px`, fontWeight: 900, color: `#${palette.accent}`, lineHeight: 1 }}>
                  {slice.percentage}%
                </div>
                <div style={{ fontSize: `${Math.max(10.5, s(13))}px`, fontWeight: 700, color: `#${palette.title}`, overflowWrap: 'anywhere' }}>{slice.label}</div>
                {slice.amount && <div style={{ fontSize: `${Math.max(9.5, s(11.5))}px`, color: `#${palette.subtitle}` }}>{slice.amount}</div>}
              </div>
            ))}
          </div>
        </div>
      );
    }

    // 14. Roadmap / Milestones
    if (
      lid === 'timing-roadmap' ||
      lid === 'milestones-timeline' ||
      lid === 'roadmap-infographic' ||
      slide.diagramData?.type === 'roadmap' ||
      (Array.isArray(slide.milestones) && slide.milestones.length > 0)
    ) {
      const milestones = slide.milestones || slide.diagramData?.milestones || [];
      const cols = Math.min(Math.max(milestones.length, 1), 5);
      return (
        <div style={{ width: '100%' }}>
          {renderHeaderBlock({ tag: getCleanTag(slide.tag, isCaseStudy ? 'CLINICAL TIMELINE' : isClientReview ? 'ROADMAP' : 'TIMING'), titleSize: 24, gapBottom: 10 })}
          {slide.startLabel && (
            <div style={{ fontSize: `${Math.max(9.5, s(11))}px`, fontWeight: 700, color: `#${palette.accentSubtitle}`, marginBottom: `${s(8)}px` }}>
              Start: {slide.startLabel}
            </div>
          )}
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap: `${s(10)}px` }}>
            {milestones.map((m, mIdx) => (
              <div key={mIdx} style={{ ...getCardSurfaceStyle(palette, scale, 12), padding: `${Math.max(8, s(12))}px`, display: 'flex', flexDirection: 'column', gap: `${s(5)}px` }}>
                <div style={{ fontSize: `${Math.max(9.5, s(11))}px`, fontWeight: 800, color: `#${palette.accent}` }}>{m.timeframe || `Phase ${mIdx + 1}`}</div>
                <div style={{ fontSize: `${Math.max(10, s(12))}px`, fontWeight: 700, color: `#${palette.title}`, overflowWrap: 'anywhere' }}>{m.title}</div>
                {m.description && <div style={{ fontSize: `${Math.max(8.5, s(10.5))}px`, color: `#${palette.subtitle}`, lineHeight: 1.38, overflowWrap: 'anywhere' }}>{m.description}</div>}
              </div>
            ))}
          </div>
        </div>
      );
    }

    // 15. SWOT / 4-Quadrant / 6-Card Grid / Multi-Column / Comparison / Process No-Image
    const isQuad =
      lid === 'swot-analysis' ||
      lid === 'four-quadrant-discussion' ||
      lid === 'four-ideas-grid' ||
      (Array.isArray(slide.quadrants) && slide.quadrants.length > 0);
    const isSixGrid = lid === 'six-card-conclusion-grid' || lid === 'six-ideas-grid';
    const isMultiCol =
      lid === 'two-column-overview' ||
      lid === 'three-column-case-overview' ||
      lid === 'three-ideas-grid' ||
      layout === 'two-column' ||
      layout === 'three-column' ||
      layout === 'comparison' ||
      (layout === 'process' && !hasExplicitDataVisual);

    if (isQuad || isSixGrid || isMultiCol) {
      const cardsData = isQuad
        ? Array.isArray(slide.quadrants) && slide.quadrants.length > 0
          ? slide.quadrants.map((q, i) => ({
              badge: q.letter || `0${i + 1}`,
              heading: String(q.label || '').toUpperCase(),
              detail: String(q.description || ''),
            }))
          : rawBullets.map((b, i) => {
              const p = parseCardPoint(b);
              return { badge: `0${i + 1}`, heading: p.title, detail: p.detail };
            })
        : (rawBullets.length > 0 ? rawBullets : ['Pillar 01', 'Pillar 02', 'Pillar 03']).map((b, i) => {
            const p = parseCardPoint(b);
            return {
              badge: layout === 'comparison' ? '✓' : isSixGrid ? String(i + 1) : `0${i + 1}`,
              heading: p.title,
              detail: p.detail,
            };
          });

      const defaultCols = lid === 'two-column-overview' || layout === 'two-column' || layout === 'comparison' ? 2 : 3;
      const cols = isSixGrid || cardsData.length > 4 ? 3 : isQuad ? 2 : cardsData.length >= 3 ? Math.min(cardsData.length, 3) : defaultCols;
      const defaultTag = lid === 'swot-analysis' ? 'SWOT' : isSixGrid ? 'CONCLUSIONS' : layout === 'comparison' ? 'COMPARISON' : layout === 'process' ? 'PROCESS' : 'OVERVIEW';

      return (
        <div style={{ width: '100%' }}>
          {renderHeaderBlock({ tag: getCleanTag(slide.tag, defaultTag), titleSize: 24, gapBottom: 12 })}
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap: `${s(12)}px` }}>
            {cardsData.map((c, idx) => (
              <div key={idx} style={{ ...getCardSurfaceStyle(palette, scale, 13), padding: `${Math.max(8, s(13))}px`, display: 'flex', flexDirection: 'column', gap: `${s(6)}px` }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: `${s(8)}px` }}>
                  <span style={{ ...getCardBadgeStyle(palette), width: `${Math.max(20, s(25))}px`, height: `${Math.max(20, s(25))}px`, borderRadius: '9999px', fontSize: `${Math.max(9, s(11))}px`, fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: '1px' }}>
                    {c.badge}
                  </span>
                  <span style={{ fontSize: `${Math.max(10, s(12.5))}px`, fontWeight: 700, color: `#${palette.title}`, lineHeight: 1.3, overflowWrap: 'anywhere' }}>
                    {c.heading}
                  </span>
                </div>
                {c.detail && (
                  <p style={{ margin: 0, fontSize: `${Math.max(9, s(10.8))}px`, lineHeight: 1.4, color: `#${palette.subtitle}`, overflowWrap: 'anywhere' }}>
                    {c.detail}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      );
    }

    // 16. Title-Only Centered Slide
    if (layout === 'title-only' && !hasExplicitDataVisual) {
      const cleanTag = getCleanTag(slide.tag);
      return (
        <div style={{ width: '100%', textAlign: 'center', padding: `0 ${s(40)}px` }}>
          {renderHeaderBlock({ tag: cleanTag, showTag: Boolean(cleanTag), centered: true, titleText: cleanTitle || 'Presentation Slide', titleSize: 32, subSize: 16, descSize: 13, bodySize: 12, gapBottom: 0 })}
        </div>
      );
    }

    // 17. Split Visual Layout (title-image, image-right, image-left, photo-showcase, process/list + image)
    const isImageLeft = layout === 'image-left';
    const wantsVisualPane =
      hasExplicitDataVisual ||
      ['title-image', 'image-right', 'image-left', 'photo-showcase'].includes(layout) ||
      lid === 'photo-showcase';

    if (wantsVisualPane) {
      const showTag = !(isClientReview && (lid === 'one-column-list' || lid === 'photo-showcase'));
      const defaultTag = layout === 'process' ? 'PROCESS' : layout === 'list' ? 'HIGHLIGHTS' : 'OVERVIEW';
      return (
        <div
          style={{
            display: 'flex',
            flexDirection: isImageLeft ? 'row-reverse' : 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: `${s(26)}px`,
            width: '100%',
          }}
        >
          <div style={{ flex: 1, minWidth: 0 }}>
            {renderHeaderBlock({ tag: getCleanTag(slide.tag, defaultTag), showTag, titleSize: 23, subSize: 12.5, descSize: 11, bodySize: 10.5, gapBottom: rawBullets.length > 0 ? 10 : 0 })}
            {rawBullets.length > 0 && renderBulletRows(rawBullets, layout === 'process' ? 'number' : 'dot')}
          </div>
          <div
            style={{
              width: `${Math.round(375 * Math.max(0.76, scale))}px`,
              height: `${Math.round(270 * Math.max(0.7, scale))}px`,
              flexShrink: 0,
              borderRadius: '14px',
              overflow: isClientReview ? 'hidden' : 'visible',
            }}
          >
            <VisualArtwork
              visual={slide.visual}
              customImageUrl={slide.customImageUrl}
              imageUrl={slide.imageUrl}
              fallbackImageUrl={resolvedFallbackUrl}
              disableExternalFallback
            />
          </div>
        </div>
      );
    }

    // 18. One-Column List / List (No Image)
    const listItems = rawBullets.length > 0 ? rawBullets : ['Highlight 1', 'Highlight 2', 'Highlight 3'];
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: `${s(28)}px`, width: '100%' }}>
        <div style={{ width: '48%', minWidth: 0 }}>
          {renderHeaderBlock({
            tag: getCleanTag(slide.tag, 'HIGHLIGHTS'),
            showTag: !(isClientReview && lid === 'one-column-list'),
            titleSize: 25,
            gapBottom: 0,
          })}
        </div>
        <div style={{ width: '49%', minWidth: 0 }}>
          {renderBulletRows(listItems, lid === 'one-column-list' ? 'check' : 'dot')}
        </div>
      </div>
    );
  };

  const customFontMeta = !isPitchDeck && !isCaseStudy && !isClientReview ? resolveFontOption(slide?.fontFamily) : null;

  return (
    <div
      style={{
        position: 'relative',
        width: '960px',
        height: '540px',
        overflow: 'hidden',
        background: stageBackground,
        color: `#${palette.title}`,
        fontFamily:
          customFontMeta?.cssFamily ||
          "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      }}
    >
      {/* Decorative Backgrounds Matching SlideCanvas */}
      {!isPitchDeck && !isCaseStudy && !isClientReview && !palette.isMinimal && !palette.hasCustomBg && designMatch && (
        <>
          <div
            style={{
              pointerEvents: 'none',
              position: 'absolute',
              right: '-60px',
              top: '-75px',
              width: '320px',
              height: '320px',
              borderRadius: '9999px',
              background: palette.isDark
                ? 'linear-gradient(135deg, rgba(124,58,237,0.45), rgba(99,102,241,0.2))'
                : 'linear-gradient(135deg, rgba(196,181,253,0.65), rgba(139,92,246,0.7))',
            }}
          />
          <div
            style={{
              pointerEvents: 'none',
              position: 'absolute',
              right: '36px',
              bottom: '-96px',
              width: '340px',
              height: '250px',
              borderRadius: '9999px',
              background: palette.isDark
                ? 'linear-gradient(45deg, rgba(109,40,217,0.45), rgba(167,139,250,0.2))'
                : 'linear-gradient(45deg, rgba(167,139,250,0.7), rgba(124,58,237,0.85))',
            }}
          />
        </>
      )}

      {isPitchDeck && (
        <>
          <svg
            style={{ pointerEvents: 'none', position: 'absolute', right: '-36px', top: '-36px', width: '280px', height: '280px', opacity: 0.75 }}
            viewBox="0 0 200 200"
            fill="none"
          >
            <path d="M50 0C100 45 130 15 170 70C210 125 180 180 200 200L200 0Z" fill={`url(#${gradId})`} />
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
                <stop stopColor="#F52572" />
                <stop offset="1" stopColor="#FA66BD" />
              </linearGradient>
            </defs>
          </svg>
          <div
            style={{
              pointerEvents: 'none',
              position: 'absolute',
              left: '-10px',
              bottom: '-10px',
              width: '170px',
              height: '120px',
              opacity: 0.2,
              backgroundImage: 'repeating-linear-gradient(45deg, #F52572 0, #F52572 3px, transparent 3px, transparent 14px)',
            }}
          />
        </>
      )}

      {isCaseStudy && (
        <>
          <div style={{ pointerEvents: 'none', position: 'absolute', right: '28px', top: '24px', display: 'flex', alignItems: 'center', gap: '10px', opacity: 0.65 }}>
            <span style={{ width: '12px', height: '12px', borderRadius: '9999px', backgroundColor: '#0D9488' }} />
            <span style={{ width: '48px', height: '6px', borderRadius: '9999px', backgroundColor: '#90C4E1' }} />
          </div>
          <div style={{ pointerEvents: 'none', position: 'absolute', left: 0, bottom: 0, width: '170px', height: '170px', borderTopRightRadius: '9999px', background: 'linear-gradient(45deg, rgba(144,196,225,0.22), rgba(212,239,225,0.12), transparent)' }} />
        </>
      )}

      {isClientReview && (
        <>
          <div style={{ pointerEvents: 'none', position: 'absolute', right: '28px', top: '24px', display: 'flex', alignItems: 'center', gap: '8px', opacity: 0.72 }}>
            <span style={{ width: '12px', height: '12px', borderRadius: '9999px', border: '1.5px solid #1E1B4B', backgroundColor: '#A694FF' }} />
            <span style={{ width: '12px', height: '12px', borderRadius: '9999px', border: '1.5px solid #1E1B4B', backgroundColor: '#FFFFFF' }} />
            <span style={{ width: '12px', height: '12px', borderRadius: '9999px', border: '1.5px solid #1E1B4B', backgroundColor: '#1E1B4B' }} />
          </div>
          <div style={{ pointerEvents: 'none', position: 'absolute', left: '22px', bottom: '18px', opacity: 0.62, display: 'flex', gap: '6px' }}>
            <div style={{ width: '24px', height: '24px', backgroundColor: '#FEF08A', border: '1.5px solid rgba(30,27,75,0.45)', borderRadius: '4px', transform: 'rotate(-6deg)' }} />
            <div style={{ width: '24px', height: '24px', backgroundColor: '#DDD6FE', border: '1.5px solid rgba(30,27,75,0.45)', borderRadius: '4px', transform: 'rotate(3deg)' }} />
          </div>
        </>
      )}

      {/* Centered Content Container */}
      <div
        style={{
          position: 'relative',
          zIndex: 10,
          width: '100%',
          height: '100%',
          padding: `30px 48px ${copy.caption ? 42 : 30}px 48px`,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          boxSizing: 'border-box',
        }}
      >
        <div data-slide-inner style={{ width: '100%' }}>
          {renderContent()}
        </div>
      </div>

      {/* Caption Footer */}
      {copy.caption && (
        <div
          style={{
            position: 'absolute',
            left: '48px',
            right: '48px',
            bottom: '12px',
            textAlign: 'center',
            fontSize: `${Math.max(8.5, s(10))}px`,
            fontStyle: 'italic',
            color: `#${palette.subtitle}`,
            zIndex: 20,
          }}
        >
          {copy.caption}
        </div>
      )}
    </div>
  );
}
