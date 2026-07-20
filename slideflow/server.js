
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

app.get("/", (req, res) => {
  res.send("🚀 SlideFlow Backend Running");
});

app.post("/generate-presentation", async (req, res) => {
  try {
    const {
      presentationType,
      description,
      frameCount,
      layout,
      theme,
      useFrameNames,
      frames
    } = req.body;

    // Backend safety validation
    const finalFrameCount = Math.min(
      parseInt(frameCount, 10),
      4
    );

    if (
      !presentationType ||
      !description ||
      !layout ||
      !theme ||
      !finalFrameCount
    ) {
      return res.status(400).json({
        success: false,
        error: "Missing required fields",
      });
    }

    const totalSlides = finalFrameCount + 2;

    let frameNamesPrompt = "";
    if (useFrameNames && Array.isArray(frames) && frames.length > 0) {
      const selectedNames = frames.slice(0, finalFrameCount).map((f, idx) => `Slide ${idx + 1}: "${f.name}"`).join(", ");
      frameNamesPrompt = `\n- STRICT REQUIREMENT: You MUST use the following selected frame names as the titles for the content slides (indices 1 to ${totalSlides - 2}) in this exact order: ${selectedNames}.`;
    }

    const prompt = `
You are an expert presentation designer, storyteller, and business consultant.

Presentation Type:
${presentationType}

Presentation Topic:
${description}

Theme:
${theme}

Layout:
${layout}

Generate exactly ${totalSlides} slides.
${frameNamesPrompt}

Rules:

- Output EXACTLY ${totalSlides} slide objects in the "slides" array. This is a strict requirement (no more, no less).
- The first slide (index 0) MUST be the Cover slide, with "tag": "Cover".
- The last slide (index ${totalSlides - 1}) MUST be the Thank You slide, with "tag": "Thank You".
- The intermediate slides (indices 1 to ${totalSlides - 2}) MUST be the content slides representing the different screens.
- Title maximum 6 words.
- Description rule:
  - For ALL content slides (both with and without images), the "description" MUST consist of 2 to 3 short, distinct, and highly informative paragraphs separated by double newlines ("\n\n"). The entire description should have a combined length of 100-130 words to thoroughly cover the topic and ensure the layout feels full, professional, and complete (never empty).
- No bullet points.
- Avoid long single-block paragraphs. Use the multi-paragraph layout split with double newlines (\n\n).
- Professional business language.
- Every slide should have a unique purpose.
- Create a logical flow from first slide to last slide.
- STRICT REQUIREMENT: Only generate a non-empty "imagePrompt" for exactly one or two content slides (preferably the first and/or second content slide). For all other slides (including Cover and Thank You), you MUST set "imagePrompt" to an empty string ("").
- Include visual style keywords appropriate for the "${theme}" theme. Avoid generic prompts like "business chart" or "illustration".

Return ONLY valid JSON.

{
  "slides": [
    {
      "tag": "",
      "title": "",
      "description": "",
      "imagePrompt": ""
    }
  ]
}
`;

    let response;

    const modelsToTry = [
      "gemini-2.5-flash",
      "gemini-2.0-flash",
      "gemini-2.0-flash-lite",
      "gemini-1.5-flash",
    ];

    for (const modelName of modelsToTry) {
      let attempts = 3;
      let delay = 2000;

      for (let attempt = 1; attempt <= attempts; attempt++) {
        try {
          console.log(`Trying model: ${modelName} (Attempt ${attempt}/${attempts})`);

          response = await ai.models.generateContent({
            model: modelName,
            contents: prompt,
            config: {
              responseMimeType: "application/json",
              temperature: 0.7,
              topP: 0.9,
              topK: 40,
            },
          });

          console.log(`Success with ${modelName}`);
          break;
        } catch (err) {
          const isRateLimit = err.message.includes("429") || 
                              err.message.includes("RESOURCE_EXHAUSTED") || 
                              (err.status && err.status === 429);

          if (isRateLimit && attempt < attempts) {
            console.warn(`Rate limit (429) hit on ${modelName}. Retrying in ${delay}ms...`);
            await new Promise(resolve => setTimeout(resolve, delay));
            delay *= 2;
          } else {
            console.error(`${modelName} failed:`, err.message);
            break;
          }
        }
      }

      if (response) {
        break;
      }
    }

    let resultJSON;
    let parsedSuccessfully = false;

    if (response) {
      try {
        resultJSON = JSON.parse(response.text);
        parsedSuccessfully = true;
      } catch {
        try {
          const cleanText = response.text
            .replace(/```json/g, "")
            .replace(/```/g, "")
            .trim();
          resultJSON = JSON.parse(cleanText);
          parsedSuccessfully = true;
        } catch (parseErr) {
          console.warn("Failed to parse Gemini response text as JSON. Error:", parseErr.message);
        }
      }
    }

    if (!parsedSuccessfully) {
      console.warn("Falling back to local template generator due to fetch failure or JSON syntax error.");
      
      const cleanDesc = description || "Our Presentation";
      const shortTitle = cleanDesc.length > 50 ? cleanDesc.substring(0, 50) + "..." : cleanDesc;

      let styleDescriptor = "clean design, professional illustration, corporate vector";
      if (theme === "dark") {
        styleDescriptor = "dark tech style, neon accents, futuristic 3d render";
      } else if (theme === "minimal") {
        styleDescriptor = "minimalist style, high-end design, elegant typography and whitespace";
      }

      const contentTemplates = [
        {
          tag: "Problem",
          title: "Current Challenges",
          description: `Addressing the core obstacles, inefficiencies, and gaps currently encountered in ${cleanDesc}. We must explore user pain points, system bottlenecks, and resource constraints to identify critical areas requiring immediate optimization and strategic intervention.\n\nBy establishing a unified approach to these challenges, we can build a strong roadmap that mitigates execution risks, aligns stakeholder expectations, and sets key performance milestones for future delivery cycles.`,
          imagePrompt: `${cleanDesc} problems and obstacles, frustrated user or system errors, ${styleDescriptor}`
        },
        {
          tag: "Solution",
          title: "Proposed Solution",
          description: `Leveraging modern frameworks, streamlined operations, and targeted solutions to resolve the primary bottlenecks. This approach ensures high reliability, seamless scalability, and long-term viability for all key stakeholders involved in the system.\n\nOur solution incorporates automated validation layers and responsive design mechanisms, allowing us to adapt dynamically to changing constraints, lower overall maintenance overhead, and guarantee standard uptime metrics.`,
          imagePrompt: `${cleanDesc} solution architecture, success metrics dashboard, ${styleDescriptor}`
        },
        {
          tag: "Key Insights",
          title: "Strategic Outlook",
          description: `Analyzing market opportunities, growth metrics, and customer value propositions for execution. By understanding these parameters, we can position our implementation to capture maximum value, achieve product-market fit, and drive sustainable growth.\n\nAdditionally, this analysis provides a clear roadmap for executing strategic milestones, mitigating operational risks, and capitalizing on emerging consumer trends to ensure long-term stability and competitive advantage.`,
          imagePrompt: ""
        },
        {
          tag: "Metrics",
          title: "Performance Indicators",
          description: `Measuring project feasibility, target audience engagement, and resource optimization parameters. We establish key baseline metrics and tracking mechanisms to ensure progress is transparently reported, helping teams align on shared delivery milestones.\n\nThese quantitative assessments enable continuous feedback loops, empower decision-makers to reallocate capital dynamically, and establish definitive benchmarks to monitor organizational capability and growth velocity over time.`,
          imagePrompt: ""
        }
      ];

      resultJSON = {
        slides: []
      };

      // 1. Cover Slide
      resultJSON.slides.push({
        tag: "Cover",
        title: shortTitle,
        description: `A comprehensive overview of ${cleanDesc}. Designed for ${presentationType || "Pitch"} layout.\n\nThis slide deck outlines the key problem statement, proposed strategy, design patterns, and operational indicators necessary for execution.`,
        imagePrompt: ""
      });

      // 2. Content Slides (exactly totalSlides - 2 slides)
      const neededContentCount = totalSlides - 2;
      for (let i = 0; i < neededContentCount; i++) {
        const template = contentTemplates[i % contentTemplates.length];
        let slideTitle = `${template.title} ${Math.floor(i / contentTemplates.length) + 1}`;
        if (useFrameNames && Array.isArray(frames) && frames[i]) {
          slideTitle = frames[i].name;
        }
        resultJSON.slides.push({
          tag: template.tag,
          title: slideTitle,
          description: template.description,
          imagePrompt: template.imagePrompt ? `${slideTitle} for ${cleanDesc}, ${template.imagePrompt}` : ""
        });
      }

      // 3. Thank You Slide (always at the end)
      resultJSON.slides.push({
        tag: "Thank You",
        title: "Thank You!",
        description: "Thank you for your time. We are open to questions, feedback, and collaborative next steps.\n\nLet's work together to bring this project to fruition and establish long-lasting, successful partnerships.",
        imagePrompt: ""
      });
    }

    // Programmatic enforcement: Clear cover and thank you slides imagePrompts
    if (resultJSON.slides.length > 0) {
      resultJSON.slides[0].imagePrompt = "";
    }
    if (resultJSON.slides.length > 1) {
      resultJSON.slides[resultJSON.slides.length - 1].imagePrompt = "";
    }

    // Isolate visible content slides (indices 1 to length - 2)
    const contentSlides = resultJSON.slides.slice(1, resultJSON.slides.length - 1);
    const targetImageCount = contentSlides.length >= 4 ? 2 : 1;

    let slidesWithImagesIndices = [];
    contentSlides.forEach((slide, idx) => {
      if (slide.imagePrompt && slide.imagePrompt.trim() !== "") {
        slidesWithImagesIndices.push(idx);
      }
    });

    if (slidesWithImagesIndices.length > targetImageCount) {
      // Clear excess images starting from the end
      for (let i = targetImageCount; i < slidesWithImagesIndices.length; i++) {
        const idxToClear = slidesWithImagesIndices[i];
        contentSlides[idxToClear].imagePrompt = "";
      }
    } else if (slidesWithImagesIndices.length < targetImageCount) {
      // Add image prompts if none exist
      let slidesWithoutImagesIndices = [];
      contentSlides.forEach((slide, idx) => {
        if (!slide.imagePrompt || slide.imagePrompt.trim() === "") {
          slidesWithoutImagesIndices.push(idx);
        }
      });
      const needed = targetImageCount - slidesWithImagesIndices.length;
      for (let i = 0; i < Math.min(needed, slidesWithoutImagesIndices.length); i++) {
        const idxToSet = slidesWithoutImagesIndices[i];
        const slide = contentSlides[idxToSet];
        slide.imagePrompt = `${slide.title}, professional slide graphic, high-quality layout asset`;
      }
    }

    // Programmatic enforcement of useFrameNames
    if (useFrameNames && Array.isArray(frames) && frames.length > 0) {
      contentSlides.forEach((slide, idx) => {
        if (frames[idx] && frames[idx].name) {
          slide.title = frames[idx].name;
        }
      });
    }

    // Enrich all slides descriptions if they are too short (pad up to 100-130 words)
    contentSlides.forEach(slide => {
      const wordCount = (slide.description || "").split(/\s+/).filter(Boolean).length;
      if (wordCount < 100) {
        const enrichments = [
          `We must continuously track key metrics, align team priorities, and optimize resource allocation to achieve maximum operational efficiency and strategic excellence.\n\nBy keeping cross-functional teams focused on unified outcomes, we minimize overhead and maximize strategic agility.`,
          `This framework establishes a foundation for long-term viability, addressing bottlenecks and scaling capabilities across all delivery units and business domains.\n\nImplementing these standards enables us to future-proof our core systems and support rapid organizational scaling.`,
          `By aligning our strategy with modern design patterns and industry standards, we ensure high quality, seamless adoption, and robust delivery for stakeholders.\n\nThis systematic approach reduces training requirements, optimizes asset reuse, and secures our market position.`,
          `This overview serves to build organizational alignment, mitigate delivery risks, and highlight focus areas for our immediate and subsequent execution phases.\n\nEstablishing clear lines of communication will ensure seamless execution and delivery of key milestones.`
        ];
        const seed = (slide.title || "").length % enrichments.length;
        slide.description = (slide.description || "").trim() + "\n\n" + enrichments[seed];
      }
    });

    // Generate free AI image URLs using Pollinations and return them directly
    const slidesWithImages = resultJSON.slides.map((slide, index) => {
      if (!slide.imagePrompt || slide.imagePrompt.trim() === "") {
        return {
          ...slide,
          imageUrl: "",
          imageBase64: "" // No image bytes needed
        };
      }
      
      const imagePrompt = slide.imagePrompt;
      const randomSeed = Math.floor(Math.random() * 1000000) + index;
      
      let themeStyles = "professional slide asset, clean design";
      if (theme === "dark") {
        themeStyles = "dark mode theme, glowing neon accents, 3d render, dark futuristic aesthetic";
      } else if (theme === "minimal") {
        themeStyles = "minimalist style, clean typography, white background, high-end presentation mockup";
      }
      
      const enhancedPrompt = `${imagePrompt}, ${themeStyles}`;
      const imageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(enhancedPrompt)}?width=1024&height=768&seed=${randomSeed}&model=flux&nologo=true`;
      
      return {
        ...slide,
        imageUrl,
        imageBase64: "" // Frontend will fetch image bytes asynchronously
      };
    });

    resultJSON.slides = slidesWithImages;

    res.json({
      success: true,
      presentationType,
      theme,
      layout,
      totalSlides: totalSlides,
      result: resultJSON,
    });
  } catch (error) {
    console.error("Presentation Error:", error);

    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

app.get("/proxy-image", async (req, res) => {
  const { url } = req.query;
  if (!url) {
    return res.status(400).send("Missing url parameter");
  }
  try {


    let attempts = 3;
    let delay = 1500;
    let response;

    for (let i = 1; i <= attempts; i++) {
      console.log(`[Proxy] Fetching (Attempt ${i}/${attempts}): ${url}`);
      try {
        response = await fetch(url);
        if (response.status === 429) {
          console.warn(`[Proxy] Rate limited (429) for ${url}. Retrying in ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
          delay *= 2;
          continue;
        }
        if (!response.ok) {
          throw new Error(`Failed to fetch image: ${response.statusText}`);
        }
        break; // Success
      } catch (err) {
        if (i === attempts) {
          throw err;
        }
        console.warn(`[Proxy] Fetch error: ${err.message}. Retrying in ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
        delay *= 2;
      }
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    
    res.set("Content-Type", response.headers.get("Content-Type") || "image/png");
    res.send(buffer);
  } catch (err) {
    console.error("[Proxy] Error after retries, serving Unsplash fallback:", err.message);
    const fallbacks = [
      "https://images.unsplash.com/photo-1557804506-669a67965ba0?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1531403009284-440f080d1e12?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=800&q=80"
    ];
    const index = Math.abs(url.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)) % fallbacks.length;
    const fallbackUrl = fallbacks[index];
    console.log(`[Proxy] Fetching fallback: ${fallbackUrl}`);
    try {
      const fallbackResponse = await fetch(fallbackUrl);
      const arrayBuffer = await fallbackResponse.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      res.set("Content-Type", "image/jpeg");
      res.send(buffer);
    } catch (fallbackErr) {
      console.error("[Proxy] Fallback fetch failed:", fallbackErr.message);
      res.status(500).send(err.message);
    }
  }
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});

