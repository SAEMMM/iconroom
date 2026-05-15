import fs from "node:fs/promises";
import path from "node:path";
import { transform } from "@svgr/core";

export type IconMode = "mono" | "twoTone" | "multiColor";

export interface IconroomConfig {
  input: string;
  output: string;
  runtime?: string;
  manifest?: string;
  componentSuffix?: string;
  twoToneSuffix?: string;
  defaultSize?: number;
}

export interface IconManifestEntry {
  name: string;
  componentName: string;
  sourceFile: string;
  generatedFile: string;
  viewBox?: string;
  mode: IconMode;
  warnings: IconWarning[];
}

export interface IconWarning {
  code: string;
  message: string;
  severity: "info" | "warning" | "error";
}

export interface IconManifest {
  icons: IconManifestEntry[];
}

export interface AnalyzeResult {
  manifest: IconManifest;
  files: IconSourceFile[];
}

export interface GenerateResult {
  manifest: IconManifest;
  generatedFiles: string[];
}

interface IconSourceFile {
  absolutePath: string;
  relativePath: string;
  svg: string;
  baseName: string;
  iconName: string;
  componentName: string;
  mode: IconMode;
  viewBox?: string;
  warnings: IconWarning[];
}

export const defaultIconroomConfig = {
  input: "src/icons/svg",
  output: "src/icons/generated",
  runtime: "src/icons",
  manifest: "src/icons/generated/manifest.json",
  componentSuffix: "Icon",
  twoToneSuffix: ".twotone",
  defaultSize: 20,
} satisfies Required<IconroomConfig>;

export function defineConfig(config: Partial<IconroomConfig>) {
  return config;
}

export function resolveConfig(config: Partial<IconroomConfig> = {}): Required<IconroomConfig> {
  const resolved = {
    ...defaultIconroomConfig,
    ...config,
  };

  return {
    ...resolved,
    manifest: config.manifest ?? path.join(resolved.output, "manifest.json"),
  };
}

export async function analyzeIcons(config: Partial<IconroomConfig> = {}): Promise<AnalyzeResult> {
  const resolved = resolveConfig(config);
  const inputDir = path.resolve(resolved.input);
  const svgPaths = await listSvgFiles(inputDir);
  const files: IconSourceFile[] = [];

  for (const absolutePath of svgPaths) {
    const svg = await fs.readFile(absolutePath, "utf8");
    const parsed = parseSvgFileName(path.basename(absolutePath), resolved);
    const relativePath = toProjectPath(path.relative(process.cwd(), absolutePath));
    const warnings = analyzeSvg(svg);
    const mode = detectMode(svg, parsed.isTwoTone);
    const viewBox = extractAttribute(svg, "viewBox");

    files.push({
      absolutePath,
      relativePath,
      svg,
      baseName: parsed.baseName,
      iconName: toIconName(parsed.baseName),
      componentName: `${toPascalCase(parsed.baseName)}${resolved.componentSuffix}`,
      mode,
      viewBox,
      warnings,
    });
  }

  assertUniqueIconNames(files);

  return {
    files,
    manifest: {
      icons: files.map((file) => toManifestEntry(file, resolved)),
    },
  };
}

export async function generateIcons(
  config: Partial<IconroomConfig> = {}
): Promise<GenerateResult> {
  const resolved = resolveConfig(config);
  const outputDir = path.resolve(resolved.output);
  const runtimeDir = path.resolve(resolved.runtime);
  const { files, manifest } = await analyzeIcons(resolved);
  const generatedFiles: string[] = [];

  await fs.mkdir(outputDir, { recursive: true });
  await fs.mkdir(runtimeDir, { recursive: true });

  for (const file of files) {
    const generatedPath = path.join(outputDir, `${file.componentName}.tsx`);
    const normalizedSvg = normalizeSvg(file.svg, file.mode, file.componentName);
    const componentCode = await transformSvg(normalizedSvg, file.componentName);

    await fs.writeFile(generatedPath, componentCode, "utf8");
    generatedFiles.push(toProjectPath(path.relative(process.cwd(), generatedPath)));
  }

  const indexPath = path.join(outputDir, "index.ts");
  const typesPath = path.join(outputDir, "types.ts");
  const manifestPath = path.resolve(resolved.manifest);
  const runtimeIconPath = path.join(runtimeDir, "Icon.tsx");
  const runtimeIndexPath = path.join(runtimeDir, "index.ts");

  await fs.writeFile(indexPath, renderGeneratedIndex(files), "utf8");
  await fs.writeFile(typesPath, renderTypes(files), "utf8");
  await fs.writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  await fs.writeFile(runtimeIconPath, renderRuntimeIcon(files, resolved), "utf8");
  await fs.writeFile(runtimeIndexPath, renderRuntimeIndex(resolved), "utf8");

  generatedFiles.push(
    toProjectPath(path.relative(process.cwd(), indexPath)),
    toProjectPath(path.relative(process.cwd(), typesPath)),
    toProjectPath(path.relative(process.cwd(), manifestPath)),
    toProjectPath(path.relative(process.cwd(), runtimeIconPath)),
    toProjectPath(path.relative(process.cwd(), runtimeIndexPath))
  );

  return { manifest, generatedFiles };
}

async function listSvgFiles(inputDir: string) {
  try {
    const entries = await fs.readdir(inputDir, { withFileTypes: true });
    return entries
      .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith(".svg"))
      .map((entry) => path.join(inputDir, entry.name))
      .sort((a, b) => a.localeCompare(b));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return [];
    }
    throw error;
  }
}

function parseSvgFileName(filename: string, config: Required<IconroomConfig>) {
  const withoutSvg = filename.replace(/\.svg$/i, "");
  const isTwoTone = withoutSvg.toLowerCase().endsWith(config.twoToneSuffix.toLowerCase());
  const baseName = isTwoTone
    ? withoutSvg.slice(0, -config.twoToneSuffix.length)
    : withoutSvg;

  return { baseName, isTwoTone };
}

function analyzeSvg(svg: string): IconWarning[] {
  const warnings: IconWarning[] = [];
  const svgTag = svg.match(/<svg\b[^>]*>/i)?.[0] ?? "";

  if (!extractAttribute(svg, "viewBox")) {
    warnings.push({
      code: "missing-viewbox",
      severity: "error",
      message: "Missing viewBox. Generated icons may not scale correctly.",
    });
  }

  for (const attr of ["width", "height"]) {
    const value = extractAttributeFromTag(svgTag, attr);
    if (value) {
      warnings.push({
        code: "fixed-size",
        severity: "info",
        message: `Fixed ${attr}="${value}" will be controlled by generated React props.`,
      });
    }
  }

  const colorMatches = [...svg.matchAll(/\b(fill|stroke)\s*=\s*"([^"]+)"/gi)];
  for (const [, attr, value] of colorMatches) {
    if (isHardcodedColor(value)) {
      warnings.push({
        code: "hardcoded-color",
        severity: "warning",
        message: `${attr}="${value}" will be normalized for icon usage.`,
      });
    }
  }

  if (/\bstyle\s*=\s*"[^"]*(fill|stroke)\s*:/i.test(svg)) {
    warnings.push({
      code: "inline-style-color",
      severity: "warning",
      message: "Inline style contains fill or stroke values.",
    });
  }

  const ids = [...svg.matchAll(/\bid\s*=\s*"([^"]+)"/gi)].map((match) => match[1]);
  for (const id of ids) {
    if (/^(a|b|c|clip\d*|paint\d+_\w+|filter\d*|mask\d*)$/i.test(id)) {
      warnings.push({
        code: "generic-id",
        severity: "warning",
        message: `Generic id "${id}" may collide in the DOM and will be prefixed.`,
      });
    }
  }

  return warnings;
}

function detectMode(svg: string, isTwoTone: boolean): IconMode {
  if (isTwoTone) return "twoTone";

  const colors = new Set<string>();
  for (const [, , value] of svg.matchAll(/\b(fill|stroke)\s*=\s*"([^"]+)"/gi)) {
    if (isHardcodedColor(value)) colors.add(value.toLowerCase());
  }

  return colors.size > 1 ? "multiColor" : "mono";
}

function normalizeSvg(svg: string, mode: IconMode, componentName: string) {
  const withPrefixedIds = prefixSvgIds(svg, componentName);
  if (mode === "twoTone") return normalizeSvgToTwoToneVars(withPrefixedIds);
  if (mode === "multiColor") return withPrefixedIds;
  return normalizeSvgToCurrentColor(withPrefixedIds);
}

function normalizeSvgToCurrentColor(svg: string) {
  return normalizeColorAttributes(svg, ({ attr, value, original }) => {
    const normalized = value.trim().toLowerCase();
    if (normalized === "none" || normalized.startsWith("url(")) return original;
    return `${attr}="currentColor"`;
  }).replace(/\bstyle\s*=\s*"([^"]*)"/g, (_match, styleText) => {
    const replaced = replaceStyleColors(styleText, () => "currentColor");
    return `style="${replaced}"`;
  });
}

function normalizeSvgToTwoToneVars(svg: string) {
  return normalizeColorAttributes(svg, ({ attr, value, original }) => {
    const normalized = value.trim().toLowerCase();
    if (normalized === "none" || normalized.startsWith("url(")) return original;
    return attr === "fill"
      ? `fill="var(--icon-bg, currentColor)"`
      : `stroke="var(--icon-fg, currentColor)"`;
  }).replace(/\bstyle\s*=\s*"([^"]*)"/g, (_match, styleText) => {
    const replaced = replaceStyleColors(styleText, (attr) =>
      attr === "fill" ? "var(--icon-bg, currentColor)" : "var(--icon-fg, currentColor)"
    );
    return `style="${replaced}"`;
  });
}

function normalizeColorAttributes(
  svg: string,
  replace: (args: { attr: "fill" | "stroke"; value: string; original: string }) => string
) {
  return svg.replace(/\b(fill|stroke)\s*=\s*"([^"]+)"/gi, (original, attr, value) =>
    replace({ attr: attr.toLowerCase() as "fill" | "stroke", value, original })
  );
}

function replaceStyleColors(styleText: string, replacement: (attr: "fill" | "stroke") => string) {
  return styleText.replace(/\b(fill|stroke)\s*:\s*([^;]+)(;?)/gi, (original, attr, value, suffix) => {
    const normalized = String(value).trim().toLowerCase();
    if (normalized === "none" || normalized.startsWith("url(")) return original;
    return `${attr}: ${replacement(attr.toLowerCase() as "fill" | "stroke")}${suffix || ""}`;
  });
}

function prefixSvgIds(svg: string, componentName: string) {
  const ids = [...svg.matchAll(/\bid\s*=\s*"([^"]+)"/gi)].map((match) => match[1]);
  let out = svg;

  for (const id of ids) {
    const prefixed = `${componentName}__${id}`;
    out = out
      .replace(new RegExp(`\\bid\\s*=\\s*"${escapeRegExp(id)}"`, "g"), `id="${prefixed}"`)
      .replace(new RegExp(`url\\(#${escapeRegExp(id)}\\)`, "g"), `url(#${prefixed})`)
      .replace(new RegExp(`href="#${escapeRegExp(id)}"`, "g"), `href="#${prefixed}"`)
      .replace(new RegExp(`xlink:href="#${escapeRegExp(id)}"`, "g"), `xlink:href="#${prefixed}"`);
  }

  return out;
}

async function transformSvg(svg: string, componentName: string) {
  return transform(
    svg,
    {
      icon: true,
      typescript: true,
      expandProps: "end",
      jsxRuntime: "automatic",
      exportType: "default",
      plugins: ["@svgr/plugin-svgo", "@svgr/plugin-jsx"],
      svgo: true,
      svgoConfig: {
        plugins: [
          { name: "preset-default", params: { overrides: { removeViewBox: false } } },
          "removeDimensions",
        ],
      },
    },
    { componentName }
  );
}

function renderGeneratedIndex(files: IconSourceFile[]) {
  const imports = files
    .map((file) => `import ${file.componentName} from "./${file.componentName}";`)
    .join("\n");
  const exports = files.map((file) => `  ${file.componentName},`).join("\n");

  return `/* AUTO-GENERATED BY ICONROOM. DO NOT EDIT. */
${imports}

export {
${exports}
};
`;
}

function renderTypes(files: IconSourceFile[]) {
  const union = files.map((file) => `"${file.iconName}"`).sort().join(" | ") || "never";
  return `/* AUTO-GENERATED BY ICONROOM. DO NOT EDIT. */
export type IconName = ${union};
`;
}

function renderRuntimeIcon(files: IconSourceFile[], config: Required<IconroomConfig>) {
  const twoToneNames = files
    .filter((file) => file.mode === "twoTone")
    .map((file) => `"${file.iconName}"`)
    .join(", ");
  const iconMap = files
    .map((file) => `  ${JSON.stringify(file.iconName)}: Icons.${file.componentName},`)
    .join("\n");

  const relativeGenerated = toRelativeImport(config.runtime, config.output);

  return `/* AUTO-GENERATED BY ICONROOM. DO NOT EDIT. */
import * as Icons from "${relativeGenerated}";
import type { IconName } from "${relativeGenerated}/types";
import type * as React from "react";

export interface IconProps extends React.SVGProps<SVGSVGElement> {
  name: IconName;
  size?: number | string;
  width?: number | string;
  height?: number | string;
  color?: string;
  bgColor?: string;
  fgColor?: string;
  title?: string;
  decorative?: boolean;
}

const twoToneNames = new Set<IconName>([${twoToneNames}]);
const iconComponents: Record<IconName, React.ComponentType<React.SVGProps<SVGSVGElement>>> = {
${iconMap}
};

export function Icon({
  name,
  size = ${config.defaultSize},
  width,
  height,
  color,
  bgColor,
  fgColor,
  title,
  decorative = !title,
  style,
  ...svgProps
}: IconProps) {
  const Component = iconComponents[name];
  if (!Component) return null;

  const ariaProps = decorative
    ? { "aria-hidden": true }
    : { role: "img", "aria-label": title ?? name };

  const isTwoTone = twoToneNames.has(name);

  return (
    <Component
      focusable="false"
      width={width ?? size}
      height={height ?? size}
      style={
        {
          color,
          "--icon-bg": bgColor,
          "--icon-fg": fgColor,
          "--icon-mode": isTwoTone ? "twoTone" : "mono",
          ...style,
        } as React.CSSProperties
      }
      {...ariaProps}
      {...svgProps}
    />
  );
}
`;
}

function renderRuntimeIndex(config: Required<IconroomConfig>) {
  const relativeGenerated = toRelativeImport(config.runtime, config.output);

  return `/* AUTO-GENERATED BY ICONROOM. DO NOT EDIT. */
export * from "./Icon";
export * from "${relativeGenerated}/types";
export * as Icons from "${relativeGenerated}";
`;
}

function toManifestEntry(file: IconSourceFile, config: Required<IconroomConfig>): IconManifestEntry {
  const generatedFile = toProjectPath(path.join(config.output, `${file.componentName}.tsx`));

  return {
    name: file.iconName,
    componentName: file.componentName,
    sourceFile: file.relativePath,
    generatedFile,
    viewBox: file.viewBox,
    mode: file.mode,
    warnings: file.warnings,
  };
}

function assertUniqueIconNames(files: IconSourceFile[]) {
  const seen = new Map<string, string>();

  for (const file of files) {
    const existing = seen.get(file.iconName);
    if (existing) {
      throw new Error(
        `Duplicate icon name "${file.iconName}" from ${existing} and ${file.relativePath}.`
      );
    }
    seen.set(file.iconName, file.relativePath);
  }
}

function toIconName(value: string) {
  const pascal = toPascalCase(value);
  return pascal.charAt(0).toLowerCase() + pascal.slice(1);
}

function toPascalCase(value: string) {
  return value
    .replace(/\.twotone$/i, "")
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
}

function extractAttribute(svg: string, attr: string) {
  const svgTag = svg.match(/<svg\b[^>]*>/i)?.[0] ?? "";
  return extractAttributeFromTag(svgTag, attr);
}

function extractAttributeFromTag(tag: string, attr: string) {
  return tag.match(new RegExp(`\\b${attr}\\s*=\\s*"([^"]+)"`, "i"))?.[1];
}

function isHardcodedColor(value: string) {
  const normalized = value.trim().toLowerCase();
  if (normalized === "none" || normalized === "currentcolor") return false;
  if (normalized.startsWith("url(") || normalized.startsWith("var(")) return false;
  return /^(#[0-9a-f]{3,8}|rgb\(|rgba\(|hsl\(|hsla\(|[a-z]+$)/i.test(normalized);
}

function toRelativeImport(fromDir: string, toDir: string) {
  const relative = toProjectPath(path.relative(fromDir, toDir));
  if (relative.startsWith(".")) return relative;
  return `./${relative}`;
}

function toProjectPath(value: string) {
  return value.split(path.sep).join("/");
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
