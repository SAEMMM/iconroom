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

export const defaultIconroomConfig = {
  input: "src/icons/svg",
  output: "src/icons/generated",
  runtime: "src/icons",
  manifest: "src/icons/generated/manifest.json",
  componentSuffix: "Icon",
  twoToneSuffix: ".twotone",
  defaultSize: 20,
} satisfies Required<IconroomConfig>;

