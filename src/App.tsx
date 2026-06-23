import { type CSSProperties, type FormEvent, useState } from "react";
import { downloadBlob, renderPngBlob } from "./download";
import { generateIcon, type GeneratedIcon, toFileName } from "./iconGenerator";
import "./styles.css";

const colorOptions = ["#141414", "#1751f1", "#0f7b5f", "#a23b00"];
const initialIcon: GeneratedIcon = {
  fileName: "document-search",
  size: 24,
  style: "outline",
  svg: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
  <g stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M8 7.5h5.5L17 11v6.5H8v-10Z"/>
    <path d="M13.5 7.5V11H17"/>
    <circle cx="11" cy="14" r="2"/>
    <path d="m12.5 15.5 2 2"/>
  </g>
</svg>`,
};

export function App() {
  const [description, setDescription] = useState(
    "검색 가능한 문서 아이콘 만들어줘. 작은 SaaS 대시보드 버튼에 들어갈 수 있게 단순하고 선명하게."
  );
  const [fileName, setFileName] = useState("document-search");
  const [size, setSize] = useState(24);
  const [previewColor, setPreviewColor] = useState(colorOptions[0]);
  const [status, setStatus] = useState("Ready");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generated, setGenerated] = useState<GeneratedIcon>(initialIcon);

  async function handleGenerate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      setIsGenerating(true);
      setStatus("Generating");
      const icon = await generateIcon({
        description,
        fileName: toFileName(fileName || description),
        size,
        style: "outline",
      });
      setGenerated(icon);
      setStatus("Generated");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Generation failed");
    } finally {
      setIsGenerating(false);
    }
  }

  async function copySvg() {
    await navigator.clipboard.writeText(generated.svg);
    setStatus("SVG copied");
  }

  function downloadSvg() {
    downloadBlob(
      `${generated.fileName}.svg`,
      new Blob([`${generated.svg}\n`], { type: "image/svg+xml" })
    );
    setStatus("SVG saved");
  }

  async function downloadPng() {
    const blob = await renderPngBlob(generated.svg, 1024);
    downloadBlob(`${generated.fileName}.png`, blob);
    setStatus("PNG saved");
  }

  return (
    <div className="app">
      <header className="topbar">
        <div>
          <h1>Iconroom</h1>
        </div>
        <div className="topbar-actions" aria-label="Generation status">
          <span className="status-dot" />
          <span>{status}</span>
        </div>
      </header>

      <main className="workspace">
        <section className="preview-pane" aria-label="Generated icon preview">
          <div className="preview-toolbar">
            <div>
              <p className="section-label">Preview</p>
              <h2>{generated.fileName}.svg</h2>
            </div>
            <div className="preview-meta">
              <span>{generated.size}px</span>
            </div>
          </div>

          <div className="preview-stage">
            <div className="icon-frame">
              <div
                className="svg-preview"
                style={{ color: previewColor }}
                dangerouslySetInnerHTML={{ __html: generated.svg }}
                aria-live="polite"
              />
            </div>
          </div>

          <div className="preview-strip" aria-label="Icon color previews">
            {colorOptions.map((color) => (
              <button
                className={color === previewColor ? "swatch is-active" : "swatch"}
                key={color}
                type="button"
                style={{ "--swatch": color } as CSSProperties}
                onClick={() => setPreviewColor(color)}
                aria-label={`${color} preview`}
              />
            ))}
          </div>
        </section>

        <aside className="control-panel" aria-label="Icon generation controls">
          <form className="form-block" onSubmit={handleGenerate}>
            <label htmlFor="description">조건</label>
            <textarea
              id="description"
              name="description"
              rows={6}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />

            <div className="field-grid">
              <label htmlFor="fileName">
                파일명
                <input
                  id="fileName"
                  type="text"
                  value={fileName}
                  onChange={(event) => setFileName(event.target.value)}
                />
              </label>
              <label htmlFor="iconSize">
                크기
                <input
                  id="iconSize"
                  type="number"
                  min={16}
                  max={128}
                  step={1}
                  value={size}
                  onChange={(event) => setSize(clamp(Number(event.target.value) || 24, 16, 128))}
                />
              </label>
            </div>

            <button className="primary-action" type="submit" disabled={isGenerating}>
              {isGenerating ? "Generating" : "Generate"}
            </button>
          </form>

          <section className="code-block" aria-label="Generated SVG code">
            <div className="panel-row">
              <label htmlFor="svgCode">SVG 코드</label>
              <button
                id="copySvg"
                className="icon-button"
                type="button"
                title="Copy SVG code"
                aria-label="Copy SVG code"
                onClick={copySvg}
              >
                Copy
              </button>
            </div>
            <textarea id="svgCode" spellCheck="false" rows={11} value={generated.svg} readOnly />
          </section>

          <div className="download-grid">
            <button type="button" onClick={downloadSvg}>
              SVG 저장
            </button>
            <button type="button" onClick={downloadPng}>
              PNG 저장
            </button>
          </div>
        </aside>
      </main>
    </div>
  );
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}
