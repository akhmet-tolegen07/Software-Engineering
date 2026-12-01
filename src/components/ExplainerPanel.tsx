import { useEffect, useState } from "react";
import { Sparkles, Loader2, AlertTriangle, ChevronDown, ChevronUp } from "lucide-react";
import { explainAvailability, type ExplainRequest } from "@/utils/llmExplainer";

interface Props {
  /** Derives the request from the current availability result; null = no result yet. */
  request: ExplainRequest | null;
}

export function ExplainerPanel({ request }: Props) {
  const [open, setOpen] = useState(false);
  const [explanation, setExplanation] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [simulateError, setSimulateError] = useState(false);

  const requestKey = request
    ? `${request.roomLabel}|${request.startTime}|${request.endTime}|${request.isAvailable}|${request.reasonCode}`
    : null;

  // Auto-generate whenever the panel opens, the toggle changes, or the
  // underlying result changes. The ignore flag discards stale async responses
  // so an outdated explanation can never repopulate the panel.
  useEffect(() => {
    if (!open || !request) {
      setExplanation(null);
      setLoading(false);
      return;
    }
    let ignore = false;
    setLoading(true);
    const useRequest = simulateError
      ? { ...request, reasonCode: "SIMULATED_ERROR" as const }
      : request;
    explainAvailability(useRequest)
      .then((res) => {
        if (!ignore) setExplanation(res.explanation);
      })
      .catch(() => {
        if (!ignore) {
          setExplanation(
            "The AI assistant is temporarily unavailable, so no explanation can be shown. " +
              "The official availability result above remains accurate."
          );
        }
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [open, requestKey, simulateError, request]);

  return (
    <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/60">
      <div className="flex flex-wrap items-center gap-2 px-4 py-3">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50"
          aria-expanded={open}
        >
          <Sparkles className="h-3.5 w-3.5 text-slate-400" />
          {open ? "Hide explanation" : "Explain availability"}
          {open ? (
            <ChevronUp className="h-3 w-3" />
          ) : (
            <ChevronDown className="h-3 w-3" />
          )}
        </button>

        {open && (
          <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-slate-500">
            <input
              type="checkbox"
              checked={simulateError}
              onChange={(e) => setSimulateError(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-300 text-amber-600 focus:ring-amber-400"
            />
            Simulate AI timeout/error
          </label>
        )}
      </div>

      {open && (
        <div className="border-t border-slate-200 px-4 py-3">
          {loading ? (
            <p className="flex items-center gap-2 text-xs text-slate-500">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Generating explanation…
            </p>
          ) : explanation ? (
            <div className="rounded-lg border border-slate-200 bg-white px-4 py-3">
              <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                AI Assistant Explanation (Generated — Informational Only)
              </p>
              <p className="whitespace-pre-line break-words text-xs leading-relaxed text-slate-700">
                {explanation}
              </p>
              {simulateError && (
                <p className="mt-2 flex items-center gap-1.5 border-t border-amber-100 pt-2 text-[10px] font-medium text-amber-600">
                  <AlertTriangle className="h-3 w-3 shrink-0" />
                  Showing fallback because "Simulate AI timeout/error" is checked.
                </p>
              )}
              <p className="mt-2 border-t border-slate-100 pt-2 text-[10px] text-slate-400">
                This text is generated for convenience only and never changes the official
                Available/Unavailable result above.
              </p>
            </div>
          ) : (
            <p className="text-xs text-slate-400">
              An informational explanation of the result above will appear here.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
