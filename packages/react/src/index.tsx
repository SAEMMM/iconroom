import type * as React from "react";

export type IconComponent = React.ComponentType<React.SVGProps<SVGSVGElement>>;

export interface CreateIconOptions<TName extends string> {
  icons: Record<string, IconComponent>;
  twoToneNames?: readonly TName[];
  defaultSize?: number | string;
}

export interface IconProps<TName extends string> extends React.SVGProps<SVGSVGElement> {
  name: TName;
  size?: number | string;
  width?: number | string;
  height?: number | string;
  color?: string;
  bgColor?: string;
  fgColor?: string;
  title?: string;
  decorative?: boolean;
}

export function createIcon<TName extends string>({
  icons,
  twoToneNames = [],
  defaultSize = 20,
}: CreateIconOptions<TName>) {
  const twoToneSet = new Set<string>(twoToneNames);

  return function Icon({
    name,
    size = defaultSize,
    width,
    height,
    color,
    bgColor,
    fgColor,
    title,
    decorative = !title,
    style,
    ...svgProps
  }: IconProps<TName>) {
    const Component = icons[toPascalCase(name)];
    if (!Component) return null;

    const ariaProps = decorative
      ? { "aria-hidden": true }
      : { role: "img", "aria-label": title ?? name };

    const resolvedWidth = width ?? size;
    const resolvedHeight = height ?? size;
    const isTwoTone = twoToneSet.has(name);

    return (
      <Component
        focusable="false"
        width={resolvedWidth}
        height={resolvedHeight}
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
  };
}

function toPascalCase(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}
