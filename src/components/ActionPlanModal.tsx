import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  ImageDown,
  Link2,
  RefreshCw,
  Share2,
  X,
} from 'lucide-react';
import type {
  HouseholdProfile,
  ImpactSummary,
  RecommendationItem,
} from '../types/airQuality';
import {
  buildShareUrl,
  createSharedPlanPayload,
  formatSocialPostCaption,
} from '../utils/sharePlan';
import { renderShareCardPngDataUrl } from '../utils/shareCardCanvas';

import { formatCachedTimestamp } from '../utils/planCache';

export type ActionPlanModalTab = 'share' | 'text';

interface ActionPlanModalProps {
  isOpen: boolean;
  initialTab?: ActionPlanModalTab;
  planText: string;
  cityName: string;
  aqi: number;
  profile: HouseholdProfile;
  items: RecommendationItem[];
  selectedIds: string[];
  impact: ImpactSummary;
  isOffline?: boolean;
  cachedAt?: string | null;
  onClose: () => void;
}

async function copyTextSafe(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      return true;
    } catch {
      return false;
    }
  }
}

export const ActionPlanModal: React.FC<ActionPlanModalProps> = ({
  isOpen,
  initialTab = 'share',
  planText,
  cityName,
  aqi,
  profile,
  items,
  selectedIds,
  impact,
  isOffline = false,
  cachedAt = null,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<ActionPlanModalTab>(initialTab);
  const [linkNonce, setLinkNonce] = useState<number>(1);
  const [copiedState, setCopiedState] = useState<
    'none' | 'link' | 'caption' | 'text'
  >('none');

  useEffect(() => {
    if (!isOpen) {
      setCopiedState('none');
      return;
    }
    setActiveTab(initialTab);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, initialTab, onClose]);

  const sharedPayload = useMemo(
    () =>
      createSharedPlanPayload({
        cityName,
        aqi,
        profile,
        items,
        selectedIds,
        impact,
        nonce: `v${linkNonce}`,
      }),
    [cityName, aqi, profile, items, selectedIds, impact, linkNonce],
  );

  const shareUrl = useMemo(() => {
    const origin =
      typeof window !== 'undefined'
        ? window.location.origin
        : 'https://clearbreath.app';
    const pathname =
      typeof window !== 'undefined' ? window.location.pathname : '/';
    return buildShareUrl(origin, pathname, sharedPayload);
  }, [sharedPayload]);

  const socialCaption = useMemo(
    () => formatSocialPostCaption(sharedPayload, shareUrl),
    [sharedPayload, shareUrl],
  );

  if (!isOpen) return null;

  const markCopied = (target: 'link' | 'caption' | 'text') => {
    setCopiedState(target);
    setTimeout(() => {
      setCopiedState((prev) => (prev === target ? 'none' : prev));
    }, 2500);
  };

  const handleCopyLink = async () => {
    if (await copyTextSafe(shareUrl)) markCopied('link');
  };

  const handleCopyCaption = async () => {
    if (await copyTextSafe(socialCaption)) markCopied('caption');
  };

  const handleCopyText = async () => {
    if (await copyTextSafe(planText)) markCopied('text');
  };

  const handleDownloadTxt = () => {
    const blob = new Blob([planText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `clearbreath-${cityName.toLowerCase().replace(/\s+/g, '-')}-plan.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadCardPng = () => {
    const dataUrl = renderShareCardPngDataUrl(sharedPayload);
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `clearbreath-${sharedPayload.planCode.toLowerCase()}-card.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleNativeShare = async () => {
    if (typeof navigator === 'undefined' || !navigator.share) return;
    try {
      await navigator.share({
        title: `Family Clean Air Plan — ${sharedPayload.city}`,
        text: socialCaption,
        url: shareUrl,
      });
    } catch {
      // User cancelled native share sheet
    }
  };

  const xShareHref = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
    socialCaption,
  )}`;
  const whatsappShareHref = `https://wa.me/?text=${encodeURIComponent(
    socialCaption,
  )}`;
  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="action-plan-title"
    >
      <div className="max-h-[92vh] w-full max-w-3xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl flex flex-col">
        <div className="flex flex-col gap-3 border-b border-slate-200 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2
              id="action-plan-title"
              className="font-display text-lg font-semibold text-slate-900"
            >
              Family Clean-Air Action Plan
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              Generate a unique shareable URL, download a social summary card, or copy text.
              {cachedAt && (
                <span className="ml-1.5 font-medium text-teal-800">
                  · {isOffline ? 'Viewing offline copy' : 'Available offline'} (saved{' '}
                  {formatCachedTimestamp(cachedAt)})
                </span>
              )}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div
              role="tablist"
              aria-label="Action plan views"
              className="flex items-center gap-1 rounded-lg bg-slate-100 p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'share'}
                onClick={() => setActiveTab('share')}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === 'share'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Share Card & URL
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'text'}
                onClick={() => setActiveTab('text')}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === 'text'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Text Summary
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close action plan summary"
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto p-6 space-y-5">
          {activeTab === 'share' ? (
            <>
              {/* Formatted Social Media Summary Card Preview */}
              <div
                data-testid="social-summary-card"
                className="rounded-2xl border border-slate-300 bg-slate-50 p-5"
              >
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-display font-semibold text-teal-800">
                      ClearBreath · Family Clean Air Plan
                    </span>
                    <span className="font-mono text-slate-500 tabular-nums">
                      {sharedPayload.planCode} · {sharedPayload.createdAt}
                    </span>
                  </div>

                  <h3 className="mt-2 font-display text-xl font-bold text-slate-900">
                    {sharedPayload.city} — AQI{' '}
                    <span className="font-mono tabular-nums">{sharedPayload.aqi}</span>{' '}
                    ({sharedPayload.severity})
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {sharedPayload.familySize}-member household daily exposure & emission plan
                  </p>

                  <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-200 pt-4 sm:grid-cols-3">
                    <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                      <p className="text-[11px] font-medium text-slate-500">
                        Indoor PM2.5 Drop
                      </p>
                      <p className="mt-0.5 font-mono text-2xl font-bold text-teal-800 tabular-nums">
                        -{sharedPayload.pm25DropPct}%
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                      <p className="text-[11px] font-medium text-slate-500">
                        Est. Indoor AQI
                      </p>
                      <p className="mt-0.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                        ~{sharedPayload.indoorAqi}
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                      <p className="text-[11px] font-medium text-slate-500">
                        Community CO2 Saved
                      </p>
                      <p className="mt-0.5 font-mono text-2xl font-bold text-emerald-800 tabular-nums">
                        {sharedPayload.co2SavedKg} kg/day
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 border-t border-slate-200 pt-3">
                    <p className="text-xs font-semibold text-slate-800 mb-2">
                      Selected Clean-Air Actions ({sharedPayload.actions.length})
                    </p>
                    {sharedPayload.actions.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        No actions selected yet. Toggle habits in the simulator to include them on your card.
                      </p>
                    ) : (
                      <ul className="space-y-1.5">
                        {sharedPayload.actions.slice(0, 4).map((action, idx) => (
                          <li
                            key={`${action.title}-${idx}`}
                            className="flex items-start justify-between gap-3 text-xs"
                          >
                            <span className="text-slate-700">
                              <span className="font-mono font-semibold text-teal-800 mr-1.5">
                                0{idx + 1}.
                              </span>
                              {action.title}
                            </span>
                            <span className="font-mono text-slate-600 tabular-nums whitespace-nowrap shrink-0">
                              -{action.pm25Pct}% PM2.5
                            </span>
                          </li>
                        ))}
                        {sharedPayload.actions.length > 4 && (
                          <li className="text-xs text-slate-500">
                            + {sharedPayload.actions.length - 4} more habits in shared link
                          </li>
                        )}
                      </ul>
                    )}
                  </div>
                </div>
              </div>

              {/* Unique Shareable URL */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="share-url-input"
                    className="text-xs font-semibold text-slate-800"
                  >
                    Unique Shareable URL
                  </label>
                  <button
                    type="button"
                    onClick={() => setLinkNonce((n) => n + 1)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-teal-800 hover:underline cursor-pointer"
                  >
                    <RefreshCw className="h-3 w-3" aria-hidden="true" />
                    Generate New Code
                  </button>
                </div>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    id="share-url-input"
                    data-testid="share-url-input"
                    type="text"
                    readOnly
                    value={shareUrl}
                    onClick={(e) => (e.target as HTMLInputElement).select()}
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-700 focus:border-teal-700 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copiedState === 'link' ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Link Copied
                      </>
                    ) : (
                      <>
                        <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Copy Share Link
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Ready-to-Post Social Caption & Actions */}
              <div className="space-y-2">
                <label
                  htmlFor="social-caption-input"
                  className="block text-xs font-semibold text-slate-800"
                >
                  Formatted Social Post Caption
                </label>
                <textarea
                  id="social-caption-input"
                  readOnly
                  rows={4}
                  value={socialCaption}
                  className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-700 focus:border-teal-700 focus:outline-none"
                />
              </div>
            </>
          ) : (
            <pre className="whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-800">
              {planText}
            </pre>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-6 py-4">
          {activeTab === 'share' ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={xShareHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
                >
                  Post on X
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
                <a
                  href={whatsappShareHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
                >
                  Share on WhatsApp
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
                {canNativeShare && (
                  <button
                    type="button"
                    onClick={handleNativeShare}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Device Share
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadCardPng}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <ImageDown className="h-4 w-4" aria-hidden="true" />
                  Download Card PNG
                </button>
                <button
                  type="button"
                  onClick={handleCopyCaption}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
                >
                  {copiedState === 'caption' ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Post Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Copy Social Post
                    </>
                  )}
                </button>
              </div>
            </>
          ) : (
            <div className="ml-auto flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleDownloadTxt}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Download .txt
              </button>
              <button
                type="button"
                onClick={handleCopyText}
                className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 transition-colors cursor-pointer"
              >
                {copiedState === 'text' ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    Copied to Clipboard
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    Copy Action Plan
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
