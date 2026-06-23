export type IconStyle = "outline";

export interface IconRequest {
  description: string;
  fileName: string;
  size: number;
  style: IconStyle;
}

export interface GeneratedIcon {
  fileName: string;
  size: number;
  style: IconStyle;
  svg: string;
}

interface GenerateIconApiResponse {
  svg?: string;
  icon?: {
    svg?: string;
  };
}

const defaultEndpoint = "/api/generate-icon";

export async function generateIcon(request: IconRequest): Promise<GeneratedIcon> {
  const endpoint = import.meta.env.VITE_ICONROOM_API_URL || defaultEndpoint;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      description: request.description,
      style: "outline",
      size: request.size,
    }),
  });

  if (!response.ok) {
    throw new Error(`Icon generation failed with ${response.status}.`);
  }

  const data = (await response.json()) as GenerateIconApiResponse;
  const svg = normalizeGeneratedSvg(data.svg ?? data.icon?.svg ?? "", request.size);

  return {
    fileName: request.fileName,
    size: request.size,
    style: request.style,
    svg,
  };
}

export function toFileName(value: string) {
  return (
    value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9가-힣]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "icon"
  );
}

function normalizeGeneratedSvg(svg: string, size: number) {
  const trimmed = stripSvgTitle(svg.trim());

  if (!/^<svg[\s>]/i.test(trimmed)) {
    throw new Error("AI response did not include a valid SVG root.");
  }

  if (/<script\b/i.test(trimmed) || /\son[a-z]+\s*=/i.test(trimmed)) {
    throw new Error("AI response included unsafe SVG content.");
  }

  if (/\b(?:href|xlink:href)\s*=\s*["']javascript:/i.test(trimmed)) {
    throw new Error("AI response included an unsafe SVG link.");
  }

  return ensureSvgSizing(trimmed, size);
}

function stripSvgTitle(svg: string) {
  return svg.replace(/<title\b[^>]*>[\s\S]*?<\/title>/gi, "").replace(/\n{3,}/g, "\n\n");
}

function ensureSvgSizing(svg: string, size: number) {
  const withWidth = /\bwidth\s*=/.test(svg)
    ? svg.replace(/\bwidth\s*=\s*["'][^"']*["']/i, `width="${size}"`)
    : svg.replace("<svg", `<svg width="${size}"`);

  const withHeight = /\bheight\s*=/.test(withWidth)
    ? withWidth.replace(/\bheight\s*=\s*["'][^"']*["']/i, `height="${size}"`)
    : withWidth.replace("<svg", `<svg height="${size}"`);

  if (/\bviewBox\s*=/.test(withHeight)) {
    return withHeight;
  }

  return withHeight.replace("<svg", '<svg viewBox="0 0 24 24"');
}
