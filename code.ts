// This file holds the main code for plugins. Code in this file has access to
// the *figma document* via the figma global object.

interface SlideData {
  id: number;
  type?: string; // Title (v1)
  title?: string; // Title (v2)
  desc?: string; // Description (v1)
  subtitle?: string; // Subtitle (v2)
  description?: string; // Description (v2)
  tag?: string;
  points?: string[];
  layout?: string;
  imagePrompt?: string;
  imageUrl?: string;
  imageBytes?: Uint8Array | number[];
  mockupClass?: string;
}

interface PluginMessage {
  type: string;
  slides?: SlideData[];
  message?: string;
  layout?: string;
  theme?: string;
  presentationType?: string;
  addSectionHeaders?: boolean;
  addPageNumbers?: boolean;
}

figma.showUI(__html__, {
  width: 430,
  height: 760
});

function getNextYOffset(): number {
  const existingFrames = figma.currentPage.children.filter(
    (node): node is FrameNode => node.type === "FRAME"
  );
  if (existingFrames.length > 0) {
    let maxY = -Infinity;
    for (const f of existingFrames) {
      if (f.y + f.height > maxY) {
        maxY = f.y + f.height;
      }
    }
    return maxY + 150; // 150px gap between rows
  }
  return 0;
}

figma.ui.onmessage = (msg: PluginMessage) => {
  if (msg.type === 'create-frame') {
    const createdFrames: FrameNode[] = [];
    let xOffset = 0;
    const yOffset = getNextYOffset();
    
    for (let i = 0; i < 8; i++) {
      const frame = figma.createFrame();
      frame.name = `SlideFlow Slide ${i + 1}`;
      frame.resize(1920, 1080);
      frame.x = xOffset;
      frame.y = yOffset;
      xOffset += 2020; // 1920 width + 100 gap
      
      figma.currentPage.appendChild(frame);
      createdFrames.push(frame);
    }
    
    figma.viewport.scrollAndZoomIntoView(createdFrames);
    figma.currentPage.selection = createdFrames;
    
    figma.notify("8 Frames created and selected successfully!");
  } else if (msg.type === 'generate-presentation') {
    // Generate presentation logic
    (async () => {
      // Load fonts
      await Promise.all([
        figma.loadFontAsync({ family: "Inter", style: "Regular" }),
        figma.loadFontAsync({ family: "Inter", style: "Medium" }),
        figma.loadFontAsync({ family: "Inter", style: "Bold" })
      ]);

      const rawSlides = msg.slides || [];
      if (rawSlides.length === 0) return;

      const theme = msg.theme || 'dark';
      // Normalize both v1 and v2 slide objects
      const normalizedSlides: SlideData[] = rawSlides.map((s: SlideData, idx: number) => {
        let mockupClass = s.mockupClass;
        if (!mockupClass) {
          if (theme === 'dark' || theme === 'auto') mockupClass = 'purple-bg';
          else if (theme === 'minimal') mockupClass = 'minimal-bg';
          else mockupClass = 'soft-purple-bg';
        }

        const rawTitle = (s.title || s.type || `Slide ${idx + 1}`).replace(/\n/g, ' ');
        let rawDesc = s.description || s.desc || s.subtitle || '';
        if (Array.isArray(s.points) && s.points.length > 0 && !s.description) {
          rawDesc = s.points.map((p: string) => `• ${p}`).join('\n');
        }

        return {
          id: s.id || idx + 1,
          type: rawTitle,
          title: rawTitle,
          desc: rawDesc,
          subtitle: s.subtitle || '',
          description: rawDesc,
          tag: s.tag || (idx === 0 ? 'COVER' : 'SLIDE'),
          layout: s.layout || (idx === 0 ? 'title-only' : 'title-image'),
          imageBytes: s.imageBytes,
          mockupClass,
        };
      });

      let activeLayout = 'single';
      if (msg.layout) {
        const l = msg.layout.toLowerCase();
        if (l === 'two' || l === 'two screens' || l === 'two-screens') activeLayout = 'two';
        else if (l === 'grid' || l.includes('grid')) activeLayout = 'grid';
      }
      const addSectionHeaders = msg.addSectionHeaders !== false;
      const addPageNumbers = msg.addPageNumbers !== false;

      const groupedContent: SlideData[][] = [];
      if (activeLayout === 'two') {
        for (let i = 0; i < normalizedSlides.length; i += 2) {
          groupedContent.push(normalizedSlides.slice(i, i + 2));
        }
      } else if (activeLayout === 'grid') {
        for (let i = 0; i < normalizedSlides.length; i += 4) {
          groupedContent.push(normalizedSlides.slice(i, i + 4));
        }
      } else {
        for (let i = 0; i < normalizedSlides.length; i++) {
          groupedContent.push([normalizedSlides[i]]);
        }
      }

      let xOffset = 0;
      const yOffset = getNextYOffset();
      const createdFrames: FrameNode[] = [];

      // Helper function to apply theme background
      function applyThemeBackground(frame: FrameNode, mockupClass: string) {
        if (mockupClass === 'purple-bg') {
          frame.fills = [{ type: 'SOLID', color: { r: 30/255, g: 27/255, b: 75/255 } }];
        } else if (mockupClass === 'minimal-bg') {
          frame.fills = [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 } }];
        } else if (mockupClass === 'soft-purple-bg') {
          frame.fills = [{ type: 'SOLID', color: { r: 253/255, g: 250/255, b: 255/255 } }];
        } else if (mockupClass === 'gradient-blue-bg') {
          frame.fills = [{ type: 'SOLID', color: { r: 239/255, g: 246/255, b: 255/255 } }];
        } else if (mockupClass === 'gradient-green-bg') {
          frame.fills = [{ type: 'SOLID', color: { r: 240/255, g: 253/255, b: 244/255 } }];
        } else {
          frame.fills = [{ type: 'SOLID', color: { r: 250/255, g: 245/255, b: 255/255 } }];
        }
      }

      interface ThemeColors {
        titleColor: RGB;
        descColor: RGB;
        tagColor: RGB;
        cardBgColor: RGB;
        cardBorderColor: RGB;
      }

      function getThemeColors(mockupClass: string): ThemeColors {
        const isDark = mockupClass === 'purple-bg';
        const isMinimal = mockupClass === 'minimal-bg';
        
        let titleColor = { r: 15/255, g: 23/255, b: 42/255 }; // Slate 900
        let descColor = { r: 100/255, g: 116/255, b: 139/255 }; // Slate 500
        let tagColor = { r: 124/255, g: 58/255, b: 237/255 }; // Violet 600
        const cardBgColor = isDark ? { r: 40/255, g: 37/255, b: 90/255 } : { r: 255/255, g: 255/255, b: 255/255 };
        const cardBorderColor = isDark ? { r: 60/255, g: 57/255, b: 115/255 } : { r: 226/255, g: 232/255, b: 240/255 };

        if (isDark) {
          titleColor = { r: 1, g: 1, b: 1 };
          descColor = { r: 203/255, g: 213/255, b: 225/255 };
          tagColor = { r: 167/255, g: 139/255, b: 250/255 };
        } else if (isMinimal) {
          titleColor = { r: 15/255, g: 23/255, b: 42/255 };
          descColor = { r: 71/255, g: 85/255, b: 105/255 };
          tagColor = { r: 124/255, g: 58/255, b: 237/255 };
        }
        return { titleColor, descColor, tagColor, cardBgColor, cardBorderColor };
      }

      // Helper to render an image onto a node
      function renderImage(node: RectangleNode, imageBytes: Uint8Array | number[] | null | undefined) {
        try {
          if (!imageBytes) return;
          let bytes: Uint8Array;
          if (imageBytes instanceof Uint8Array) {
            bytes = imageBytes;
          } else if (Array.isArray(imageBytes)) {
            bytes = new Uint8Array(imageBytes);
          } else if (typeof imageBytes === 'object' && imageBytes !== null) {
            bytes = new Uint8Array(Object.values(imageBytes));
          } else {
            throw new Error("Invalid bytes format");
          }
          const img = figma.createImage(bytes);
          node.fills = [{
            type: 'IMAGE',
            imageHash: img.hash,
            scaleMode: 'FILL'
          }];
        } catch (err) {
          console.error("Error creating image node:", err);
        }
      }

      // Helper to draw a centered Cover slide
      function drawCoverCard(
        parentFrame: FrameNode,
        title: string,
        subtitle: string,
        tag: string,
        themeColors: ThemeColors
      ) {
        const coverFrame = figma.createFrame();
        coverFrame.name = "Cover Content";
        coverFrame.resize(1920, 1080);
        coverFrame.fills = [];
        coverFrame.layoutMode = "VERTICAL";
        coverFrame.primaryAxisAlignItems = "CENTER";
        coverFrame.counterAxisAlignItems = "CENTER";
        coverFrame.itemSpacing = 28;
        coverFrame.paddingLeft = 180;
        coverFrame.paddingRight = 180;
        parentFrame.appendChild(coverFrame);

        // Tag Pill
        if (tag && addSectionHeaders) {
          const pill = figma.createFrame();
          pill.name = "Tag Pill";
          pill.layoutMode = "HORIZONTAL";
          pill.paddingLeft = 20;
          pill.paddingRight = 20;
          pill.paddingTop = 8;
          pill.paddingBottom = 8;
          pill.cornerRadius = 20;
          pill.fills = [{ type: 'SOLID', color: themeColors.cardBgColor }];
          pill.strokes = [{ type: 'SOLID', color: themeColors.tagColor }];
          pill.strokeWeight = 1.5;

          const tagText = figma.createText();
          tagText.fontName = { family: "Inter", style: "Bold" };
          tagText.characters = tag.toUpperCase();
          tagText.fontSize = 14;
          tagText.fills = [{ type: 'SOLID', color: themeColors.tagColor }];
          pill.appendChild(tagText);
          coverFrame.appendChild(pill);
        }

        // Title
        const titleText = figma.createText();
        titleText.fontName = { family: "Inter", style: "Bold" };
        titleText.characters = title || "Presentation Title";
        titleText.fontSize = 68;
        titleText.textAlignHorizontal = "CENTER";
        titleText.fills = [{ type: 'SOLID', color: themeColors.titleColor }];
        titleText.resize(1500, 140);
        titleText.textAutoResize = "HEIGHT";
        coverFrame.appendChild(titleText);

        // Subtitle
        if (subtitle) {
          const subText = figma.createText();
          subText.fontName = { family: "Inter", style: "Medium" };
          subText.characters = subtitle;
          subText.fontSize = 26;
          subText.textAlignHorizontal = "CENTER";
          subText.fills = [{ type: 'SOLID', color: themeColors.descColor }];
          subText.resize(1200, 80);
          subText.textAutoResize = "HEIGHT";
          coverFrame.appendChild(subText);
        }
      }

      // Helper to draw a screen card inside a parent frame
      function drawScreenCard(
        parentFrame: FrameNode,
        title: string | undefined,
        description: string | undefined,
        tag: string | undefined,
        imageBytes: Uint8Array | number[] | null | undefined,
        x: number,
        y: number,
        w: number,
        h: number,
        themeColors: ThemeColors,
        slideLayout?: string
      ) {
        // Determine typography and padding dynamically based on height (Grid layout vs other layouts)
        const isGridCard = h < 600;
        const isTwoCard = w < 1000 && h > 600;
        const isSingleCard = w > 1000;
        const hasImage = !!(imageBytes && imageBytes.length > 0);

        let padding = 60;
        let tagFontSize = 18;
        let titleFontSize = 36;
        let descFontSize = 20;

        if (isGridCard) {
          padding = 32;
          tagFontSize = 12;
          titleFontSize = 20;
          descFontSize = 13;
        } else if (isTwoCard) {
          padding = 44;
          tagFontSize = 14;
          titleFontSize = 26;
          descFontSize = hasImage ? 14 : 16;
        } else if (isSingleCard) {
          padding = 60;
          tagFontSize = 18;
          titleFontSize = 36;
          descFontSize = hasImage ? 16 : 20;
        }

        // Create main Auto Layout card frame in the partition
        const cardFrame = figma.createFrame();
        cardFrame.name = "Content Card";
        cardFrame.x = x;
        cardFrame.y = y;
        cardFrame.resize(w, h);
        cardFrame.fills = []; // Transparent to show slide background
        cardFrame.layoutMode = "VERTICAL";
        cardFrame.paddingLeft = padding;
        cardFrame.paddingRight = padding;
        cardFrame.paddingTop = padding;
        cardFrame.paddingBottom = padding;
        cardFrame.itemSpacing = isGridCard ? 12 : (isTwoCard ? 16 : 24);
        cardFrame.primaryAxisSizingMode = "FIXED";
        cardFrame.counterAxisSizingMode = "FIXED";
        
        parentFrame.appendChild(cardFrame);

        // 1. Tag (Section Header)
        if (tag && tag.trim() !== "" && addSectionHeaders) {
          const tagNode = figma.createText();
          tagNode.fontName = { family: "Inter", style: "Bold" };
          tagNode.characters = (tag || "").toUpperCase();
          tagNode.fontSize = tagFontSize;
          tagNode.fills = [{ type: 'SOLID', color: themeColors.tagColor }];
          tagNode.layoutAlign = "STRETCH";
          cardFrame.appendChild(tagNode);
        }

        // 2. Title
        const titleNode = figma.createText();
        titleNode.fontName = { family: "Inter", style: "Bold" };
        titleNode.characters = title || "";
        titleNode.fontSize = titleFontSize;
        titleNode.fills = [{ type: 'SOLID', color: themeColors.titleColor }];
        titleNode.layoutAlign = "STRETCH";
        titleNode.textAutoResize = "HEIGHT";
        cardFrame.appendChild(titleNode);
        
        // 3. Description & Image Row
        if (hasImage) {
          // Horizontal layout for description and image side by side
          const bodyRow = figma.createFrame();
          bodyRow.name = "Body Row";
          bodyRow.fills = [];
          bodyRow.layoutMode = "HORIZONTAL";
          bodyRow.layoutAlign = "STRETCH";
          bodyRow.primaryAxisSizingMode = "FIXED";
          bodyRow.counterAxisSizingMode = "FIXED";
          bodyRow.layoutGrow = 1;
          bodyRow.itemSpacing = isGridCard ? 20 : (isTwoCard ? 28 : 36);
          
          cardFrame.appendChild(bodyRow);

          // Description text
          const descNode = figma.createText();
          descNode.fontName = { family: "Inter", style: "Regular" };
          descNode.characters = description || "";
          descNode.fontSize = descFontSize;
          descNode.fills = [{ type: 'SOLID', color: themeColors.descColor }];
          descNode.layoutGrow = 1;
          descNode.textAutoResize = "HEIGHT";
          // Image rectangle
          const availableWidth = w - padding * 2;
          const gap = isGridCard ? 20 : (isTwoCard ? 28 : 36);
          const imgPercent = isGridCard ? 0.45 : (isTwoCard ? 0.40 : 0.43);
          const imgWidth = Math.floor((availableWidth - gap) * imgPercent);
          
          const imgNode = figma.createRectangle();
          imgNode.name = "Image";
          imgNode.resize(imgWidth, 10); // height stretches to fit row
          imgNode.layoutAlign = "STRETCH";
          imgNode.cornerRadius = 16;
          
          if (slideLayout === 'image-left') {
            bodyRow.appendChild(imgNode);
            bodyRow.appendChild(descNode);
          } else {
            bodyRow.appendChild(descNode);
            bodyRow.appendChild(imgNode);
          }
          renderImage(imgNode, imageBytes);
        } else {
          // No image: full-width description directly under title
          const descNode = figma.createText();
          descNode.fontName = { family: "Inter", style: "Regular" };
          descNode.characters = description || "";
          descNode.fontSize = descFontSize;
          descNode.fills = [{ type: 'SOLID', color: themeColors.descColor }];
          descNode.layoutAlign = "STRETCH";
          descNode.layoutGrow = 1;
          descNode.textAutoResize = "HEIGHT";
          cardFrame.appendChild(descNode);
        }
      }

      for (let slideIdx = 0; slideIdx < groupedContent.length; slideIdx++) {
        const group = groupedContent[slideIdx];
        const primarySlide = group[0];
        
        const frame = figma.createFrame();
        frame.name = primarySlide.type || `Slide ${slideIdx + 1}`;
        frame.resize(1920, 1080);
        frame.x = xOffset;
        frame.y = yOffset;
        xOffset += 2020;
        figma.currentPage.appendChild(frame);
        createdFrames.push(frame);

        applyThemeBackground(frame, primarySlide.mockupClass || 'purple-bg');
        const themeColors = getThemeColors(primarySlide.mockupClass || 'purple-bg');

        if (activeLayout === 'two') {
          // Two Screens Layout: split frame in half (Left / Right)
          const screen1 = group[0];
          const screen2 = group[1]; // might be undefined

          // Divider Line (Vertical)
          const divider = figma.createRectangle();
          divider.name = "Center Divider (V)";
          divider.x = 960;
          divider.y = 80;
          divider.resize(2, 920);
          divider.fills = [{ type: 'SOLID', color: themeColors.cardBorderColor }];
          frame.appendChild(divider);

          // Screen 1: Left Partition
          drawScreenCard(
            frame,
            screen1.type,
            screen1.desc,
            screen1.tag || `Screen ${slideIdx * 2 + 1}`,
            screen1.imageBytes,
            0, 0, 960, 1080,
            themeColors
          );

          // Screen 2: Right Partition
          if (screen2) {
            drawScreenCard(
              frame,
              screen2.type,
              screen2.desc,
              screen2.tag || `Screen ${slideIdx * 2 + 2}`,
              screen2.imageBytes,
              960, 0, 960, 1080,
              themeColors
            );
          } else {
            drawScreenCard(
              frame,
              "Placeholder Screen",
              "Add another screen in the dashboard setup.",
              "EMPTY",
              null,
              960, 0, 960, 1080,
              themeColors
            );
          }
        } else if (activeLayout === 'grid') {
          // Grid (4) Layout: split frame in 4 quadrants (2x2 grid)
          const w = 960;
          const h = 540;

          // Dividers (Cross: Horizontal & Vertical)
          const vDivider = figma.createRectangle();
          vDivider.name = "Grid Divider (V)";
          vDivider.x = 960;
          vDivider.y = 80;
          vDivider.resize(2, 920);
          vDivider.fills = [{ type: 'SOLID', color: themeColors.cardBorderColor }];
          frame.appendChild(vDivider);

          const hDivider = figma.createRectangle();
          hDivider.name = "Grid Divider (H)";
          hDivider.x = 80;
          hDivider.y = 540;
          hDivider.resize(1760, 2);
          hDivider.fills = [{ type: 'SOLID', color: themeColors.cardBorderColor }];
          frame.appendChild(hDivider);

          for (let gIdx = 0; gIdx < 4; gIdx++) {
            const screen = group[gIdx];
            const row = Math.floor(gIdx / 2);
            const col = gIdx % 2;
            const x = col * w;
            const y = row * h;

            if (screen) {
              drawScreenCard(
                frame,
                screen.type,
                screen.desc,
                screen.tag || `Screen ${slideIdx * 4 + gIdx + 1}`,
                screen.imageBytes,
                x, y, w, h,
                themeColors
              );
            } else {
              drawScreenCard(
                frame,
                `Grid Slot ${gIdx + 1}`,
                "Add more screen frames in the setup.",
                "EMPTY",
                null,
                x, y, w, h,
                themeColors
              );
            }
          }
        } else {
          // Single Screen Layout: full 1920x1080 frame
          const screen = group[0];
          const isCover =
            screen.layout === 'title-only' ||
            (slideIdx === 0 && (screen.layout === 'title-only' || screen.tag === 'COVER'));

          if (isCover) {
            drawCoverCard(
              frame,
              screen.type || screen.title || "Presentation Title",
              screen.subtitle || screen.desc || "",
              screen.tag || "COVER",
              themeColors
            );
          } else {
            drawScreenCard(
              frame,
              screen.type,
              screen.desc,
              screen.tag || "Screen",
              screen.imageBytes,
              0, 0, 1920, 1080,
              themeColors,
              screen.layout
            );
          }
        }

        if (addPageNumbers) {
          const pageNumNode = figma.createText();
          frame.appendChild(pageNumNode);
          pageNumNode.fontName = { family: "Inter", style: "Medium" };
          pageNumNode.characters = String(slideIdx + 1);
          pageNumNode.fontSize = 18;
          pageNumNode.fills = [{ type: 'SOLID', color: themeColors.descColor }];
          pageNumNode.x = 1920 - 60 - 40; // 60 padding, 40 width buffer
          pageNumNode.y = 1080 - 60 - 24; // 60 padding, 24 height buffer
          pageNumNode.resize(40, 24);
          pageNumNode.textAlignHorizontal = "RIGHT";
        }
      }
      figma.viewport.scrollAndZoomIntoView(createdFrames);
      figma.notify("Presentation deck generated successfully!");
    })();
  } else if (msg.type === 'close') {
    figma.closePlugin();
  } else if (msg.type === 'notify') {
    figma.notify(msg.message || "");
  } else if (msg.type === 'request-selection-for-generate') {
    const selectedNodes = figma.currentPage.selection;
    const selectedFrames = selectedNodes.filter(node => node.type === "FRAME");
    figma.ui.postMessage({
      type: 'selection-for-generate',
      frames: selectedFrames.map(f => ({ id: f.id, name: f.name })),
      payload: msg
    });
  }
};

// Listen for selection changes to update the UI with current selected frames
function sendSelectionToUI() {
  const selectedNodes = figma.currentPage.selection;
  const selectedFrames = selectedNodes.filter(node => node.type === "FRAME");
  figma.ui.postMessage({
    type: 'selection-change',
    count: selectedFrames.length,
    frames: selectedFrames.map(f => ({ id: f.id, name: f.name }))
  });
}

figma.on("selectionchange", sendSelectionToUI);

// Trigger initial selection send a bit after UI is ready
setTimeout(sendSelectionToUI, 1000);
