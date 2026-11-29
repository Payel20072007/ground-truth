"use client";

import React, { useState } from "react";
import { CheckCircle2, ImagePlus, ScanSearch, X } from "lucide-react";
import { CustomPairAnalysisResponse } from "@/types/groundTruth";

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAnalyzePair: (formData: FormData) => Promise<CustomPairAnalysisResponse>;
  onAddAnalyzedSite: (
    result: CustomPairAnalysisResponse,
    meta: { name: string; region: string }
  ) => void;
}

export function UploadModal({
  isOpen,
  onClose,
  onAnalyzePair,
  onAddAnalyzedSite,
}: UploadModalProps) {
  const [siteId, setSiteId] = useState("GT-042");
  const [name, setName] = useState("Talcher North Strip Expansion");
  const [region, setRegion] = useState("Angul, Odisha");
  const [beforeFile, setBeforeFile] = useState<File | null>(null);
  const [afterFile, setAfterFile] = useState<File | null>(null);
  const [beforePreview, setBeforePreview] = useState<string | null>(null);
  const [afterPreview, setAfterPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CustomPairAnalysisResponse | null>(null);

  if (!isOpen) return null;

  const handleFileChange = (file: File | null, kind: "before" | "after") => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (kind === "before") {
        setBeforeFile(file);
        setBeforePreview(String(reader.result));
      } else {
        setAfterFile(file);
        setAfterPreview(String(reader.result));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!beforeFile || !afterFile) {
      setError(
        "Select both Before and After satellite PNG files, or use Run demo pair."
      );
      return;
    }

    const formData = new FormData();
    formData.append("before_file", beforeFile);
    formData.append("after_file", afterFile);
    formData.append("site_id", siteId.trim() || "GT-042");
    formData.append("name", name.trim() || "Custom AOI pair");
    formData.append("region", region.trim() || "Eastern India belt");

    setSubmitting(true);
    try {
      const res = await onAnalyzePair(formData);
      setResult(res);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to run change detection on the uploaded pair."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoSubmit = async () => {
    setError(null);
    const dummyBlob = new Blob(["synthetic-png-placeholder"], {
      type: "image/png",
    });
    const formData = new FormData();
    formData.append("before_file", dummyBlob, "before_baseline.png");
    formData.append("after_file", dummyBlob, "after_excavation.png");
    formData.append("site_id", siteId.trim() || "GT-042");
    formData.append("name", name.trim() || "Talcher North Strip Expansion");
    formData.append("region", region.trim() || "Angul, Odisha");

    setSubmitting(true);
    try {
      const res = await onAnalyzePair(formData);
      setResult(res);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to run demo pair analysis."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddAndClose = () => {
    if (!result) return;
    onAddAnalyzedSite(result, { name, region });
    setResult(null);
    onClose();
  };

  const priorityClass =
    result?.priority === "high"
      ? "text-[#EF4444] border-[#EF4444]/50"
      : result?.priority === "medium"
        ? "text-[#F59E0B] border-[#F59E0B]/50"
        : "text-[#22C55E] border-[#22C55E]/50";

  return (
    <div className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/75 p-4">
      <div className="gt-hud-panel relative w-full max-w-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#2C2F38] bg-[#181A1F] px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#2C2F38] bg-[#1E2027] text-[#22D3EE]">
              <ScanSearch className="h-4 w-4" strokeWidth={1.75} />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[#F3F4F6]">
                Image pair analyzer
              </h2>
              <p className="text-xs text-[#A1A6B3]">
                Compute change mask, NDVI delta, and TruthScore from Before and
                After imagery
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-[8px] p-1 text-[#A1A6B3] transition-colors duration-150 hover:bg-[#252830] hover:text-[#F3F4F6] focus-visible:outline-2 focus-visible:outline-[#22D3EE]"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#A1A6B3]">
                Site ID
              </label>
              <input
                type="text"
                value={siteId}
                onChange={(e) => setSiteId(e.target.value)}
                required
                className="w-full rounded-[8px] border border-[#2C2F38] bg-[#121316] px-3 py-2 font-mono text-xs text-[#F3F4F6] focus:border-[#22D3EE] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#A1A6B3]">
                Site name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full rounded-[8px] border border-[#2C2F38] bg-[#121316] px-3 py-2 text-xs text-[#F3F4F6] focus:border-[#22D3EE] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#A1A6B3]">
                Region
              </label>
              <input
                type="text"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                required
                className="w-full rounded-[8px] border border-[#2C2F38] bg-[#121316] px-3 py-2 text-xs text-[#F3F4F6] focus:border-[#22D3EE] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {(
              [
                {
                  kind: "before" as const,
                  title: "Before satellite PNG",
                  preview: beforePreview,
                  file: beforeFile,
                },
                {
                  kind: "after" as const,
                  title: "After satellite PNG",
                  preview: afterPreview,
                  file: afterFile,
                },
              ] as const
            ).map((slot) => (
              <label
                key={slot.kind}
                className="flex cursor-pointer flex-col items-center justify-center rounded-[8px] border border-dashed border-[#2C2F38] bg-[#1E2027] p-3 text-center transition-colors duration-150 hover:border-[#22D3EE]"
              >
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) =>
                    handleFileChange(e.target.files?.[0] || null, slot.kind)
                  }
                />
                {slot.preview ? (
                  <img
                    src={slot.preview}
                    alt={slot.title}
                    className="mb-2 h-28 w-full rounded-[8px] object-cover"
                  />
                ) : (
                  <ImagePlus
                    className="mb-2 h-6 w-6 text-[#22D3EE]"
                    strokeWidth={1.75}
                  />
                )}
                <span className="text-xs font-medium text-[#F3F4F6]">
                  {slot.title}
                </span>
                <span className="mt-1 text-xs text-[#A1A6B3]">
                  {slot.file ? slot.file.name : "Select PNG or JPG file"}
                </span>
              </label>
            ))}
          </div>

          {error && (
            <p className="rounded-[8px] border border-[#EF4444]/50 bg-[#1E2027] px-3 py-2 text-xs text-[#EF4444]">
              {error}
            </p>
          )}

          {result && (
            <div className="gt-hud-subcard p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F3F4F6]">
                  <CheckCircle2
                    className="h-4 w-4 text-[#22D3EE]"
                    strokeWidth={1.75}
                  />
                  Analysis complete —{" "}
                  <span className="font-mono">{result.site_id}</span>
                </span>
                <span
                  className={`rounded-[8px] border bg-[#181A1F] px-2 py-0.5 text-xs font-medium ${priorityClass}`}
                >
                  {result.priority === "high"
                    ? "High priority"
                    : result.priority === "medium"
                      ? "Medium priority"
                      : "Low priority"}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                <div className="h-28 overflow-hidden rounded-[8px] border border-[#2C2F38] sm:col-span-6">
                  <img
                    src={result.mask_url}
                    alt="OpenCV change mask"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2 sm:col-span-6 sm:grid-cols-1">
                  <div className="flex items-center justify-between rounded-[8px] border border-[#2C2F38] bg-[#181A1F] px-3 py-1.5 text-xs">
                    <span className="text-[#A1A6B3]">Changed area</span>
                    <span className="font-semibold tabular-nums text-[#F3F4F6]">
                      {result.area_changed_ha.toFixed(1)} ha
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-[8px] border border-[#2C2F38] bg-[#181A1F] px-3 py-1.5 text-xs">
                    <span className="text-[#A1A6B3]">NDVI change</span>
                    <span className="font-semibold tabular-nums text-[#F3F4F6]">
                      {result.ndvi_drop.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-[8px] border border-[#2C2F38] bg-[#181A1F] px-3 py-1.5 text-xs">
                    <span className="text-[#A1A6B3]">TruthScore</span>
                    <span className="font-semibold tabular-nums text-[#22D3EE]">
                      {result.truth_score}/100
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#2C2F38] pt-3">
            <button
              type="button"
              onClick={handleDemoSubmit}
              disabled={submitting}
              className="rounded-[8px] border border-[#2C2F38] bg-[#1E2027] px-3 py-2 text-xs font-medium text-[#A1A6B3] transition-colors duration-150 hover:bg-[#252830] hover:text-[#F3F4F6] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-[#22D3EE]"
            >
              Run demo pair
            </button>

            <div className="flex items-center gap-2">
              {result && (
                <button
                  type="button"
                  onClick={handleAddAndClose}
                  className="rounded-[8px] border border-[#22D3EE] bg-[#1E2027] px-3 py-2 text-xs font-medium text-[#22D3EE] transition-colors duration-150 hover:bg-[#252830] focus-visible:outline-2 focus-visible:outline-[#22D3EE]"
                >
                  Add to map
                </button>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="rounded-[8px] bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#121316] transition-colors duration-150 hover:bg-[#06B6D4] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-[#22D3EE]"
              >
                {submitting ? "Analyzing..." : "Analyze image pair"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
