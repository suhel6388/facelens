"use client";

import * as React from "react";
import { ImagePlus, ShieldAlert, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { ALLOWED_IMAGE_MIME_TYPES, MAX_UPLOAD_SIZE_BYTES } from "@app/validation";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  StatusBadge,
} from "@app/ui";
import { AppShell } from "@/components/layout/app-shell";
import { useWorkspaceSession } from "@/hooks/use-workspace-session";
import { ApiClientError, aiApi, type GeminiAnalysisResult } from "@/lib/api-client";

const PRESET_PROMPTS = [
  "Describe visible objects, text/OCR, and scene environment in this image.",
  "Inspect lighting, camera angle, and image quality artifacts.",
  "List any readable signs, labels, or metadata clues visible in the frame.",
] as const;

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const commaIdx = result.indexOf(",");
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error("Failed to read image file."));
    reader.readAsDataURL(file);
  });
}

export default function AiAnalysisPage() {
  const { me, workspace, loading: sessionLoading } = useWorkspaceSession();
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);
  const [prompt, setPrompt] = React.useState<string>(PRESET_PROMPTS[0]);
  const [purposeConfirmed, setPurposeConfirmed] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [result, setResult] = React.useState<GeminiAnalysisResult | null>(null);

  React.useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    if (!(ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(file.type)) {
      toast.error("Only JPEG, PNG, or WebP images are accepted.");
      return;
    }
    if (file.size > MAX_UPLOAD_SIZE_BYTES) {
      toast.error("Image exceeds the 10 MB maximum file size.");
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setResult(null);
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      toast.error("Please select an image to analyze.");
      return;
    }
    if (prompt.trim().length < 3) {
      toast.error("Please enter a prompt describing what you want to analyze.");
      return;
    }
    if (!purposeConfirmed) {
      toast.error("Please confirm authorized visual research use.");
      return;
    }

    setSubmitting(true);
    setResult(null);
    try {
      const imageBase64 = await fileToBase64(selectedFile);
      const response = await aiApi.analyzeImage({
        prompt: prompt.trim(),
        mimeType: selectedFile.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number],
        imageBase64,
        purposeConfirmed: true,
      });
      setResult(response);
      toast.success("AI visual analysis complete");
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Failed to analyze image.");
    } finally {
      setSubmitting(false);
    }
  };

  if (sessionLoading || !me) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#050505] text-sm text-[#929292]">
        Verifying authenticated session...
      </div>
    );
  }

  return (
    <AppShell
      title="AI Visual Analysis"
      workspaceName={workspace?.name ?? "Workspace"}
      userName={me?.user.name}
    >
      <div className="mx-auto flex max-w-4xl flex-col gap-6">
        <Card>
          <CardContent className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden="true" />
            <div className="text-sm text-muted">
              <p className="font-medium text-white">
                Privacy-Safe Gemini Visual Q&amp;A (JWT Authenticated)
              </p>
              <p className="mt-1">
                Analyze visible objects, OCR/text, lighting, and scene details via{" "}
                <span className="font-mono text-xs text-white">POST /api/v1/ai/analyze-image</span>.
                FaceLens does not identify private individuals or search public social media.
              </p>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>Analyze Image with Gemini</span>
              </CardTitle>
              <CardDescription>
                Upload a JPEG, PNG, or WebP image and enter a visual analysis prompt.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAnalyze} className="flex flex-col gap-4">
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleFile(e.dataTransfer.files[0]);
                  }}
                  className="flex flex-col items-center justify-center rounded-[10px] border border-dashed border-white/[0.16] bg-[#111111] p-6 text-center"
                >
                  {previewUrl ? (
                    <div className="flex w-full items-center gap-4 text-left">
                      <img
                        src={previewUrl}
                        alt={selectedFile?.name ?? "Selected image"}
                        className="h-20 w-20 shrink-0 rounded-lg border border-border object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-white">
                          {selectedFile?.name}
                        </p>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          className="mt-2"
                          onClick={() => fileInputRef.current?.click()}
                        >
                          Change image
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <ImagePlus className="h-7 w-7 text-muted" aria-hidden="true" />
                      <p className="mt-2 text-sm font-medium text-white">
                        Drop an image here or choose a file
                      </p>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        className="mt-3"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        Choose image
                      </Button>
                    </>
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={ALLOWED_IMAGE_MIME_TYPES.join(",")}
                    className="sr-only"
                    aria-label="Choose image for AI analysis"
                    onChange={(e) => handleFile(e.target.files?.[0])}
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  {PRESET_PROMPTS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setPrompt(preset)}
                      className="rounded-md border border-white/[0.12] bg-[#111111] px-2.5 py-1 text-left text-[11px] text-muted transition-colors hover:border-white/30 hover:text-white"
                    >
                      {preset.slice(0, 42)}...
                    </button>
                  ))}
                </div>

                <Input
                  label="Analysis prompt"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Describe what you want to inspect..."
                  required
                />

                <label className="flex items-start gap-2.5 text-xs text-muted">
                  <input
                    type="checkbox"
                    checked={purposeConfirmed}
                    onChange={(e) => setPurposeConfirmed(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-border accent-primary"
                  />
                  <span>
                    I confirm authorized visual research use and understand AI responses are
                    descriptive estimates, not identity verification.
                  </span>
                </label>

                <Button type="submit" loading={submitting}>
                  Run AI Analysis
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-5">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle>Analysis Output</CardTitle>
                {result ? <StatusBadge status="completed" label={result.model} /> : null}
              </div>
              <CardDescription>Response from Gemini visual analysis endpoint</CardDescription>
            </CardHeader>
            <CardContent>
              {result ? (
                <div className="flex flex-col gap-4">
                  <div className="whitespace-pre-wrap rounded-[8px] border border-white/[0.12] bg-[#111111] p-4 text-sm leading-relaxed text-white">
                    {result.answer}
                  </div>
                  <p className="text-xs text-muted">{result.disclaimer}</p>
                </div>
              ) : (
                <div className="rounded-[8px] border border-dashed border-white/[0.12] bg-[#111111] px-4 py-10 text-center text-sm text-muted">
                  Upload an image and submit a prompt to view Gemini visual analysis results.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
