import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type {
  BudgetPreference,
  CommuteMode,
  CookingHeating,
  HomeVentilation,
  HouseholdProfile,
  WorkMode,
} from '../types/airQuality';

interface HouseholdProfileModalProps {
  isOpen: boolean;
  profile: HouseholdProfile;
  onClose: () => void;
  onSave: (updated: HouseholdProfile) => void;
}

export const HouseholdProfileModal: React.FC<HouseholdProfileModalProps> = ({
  isOpen,
  profile,
  onClose,
  onSave,
}) => {
  const [draft, setDraft] = useState<HouseholdProfile>(profile);

  useEffect(() => {
    if (isOpen) {
      setDraft(profile);
    }
  }, [isOpen, profile]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="household-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2
              id="household-modal-title"
              className="font-display text-lg font-semibold text-slate-900"
            >
              Household & Lifestyle Profile
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              Tailors air-quality alerts, indoor hacks, and commute alternatives to your home.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close household profile modal"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 px-6 py-5">
          {/* Household Size & Vulnerable Members */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label
                htmlFor="family-size-input"
                className="text-sm font-semibold text-slate-900"
              >
                Household Members
              </label>
              <input
                id="family-size-input"
                type="number"
                min={1}
                max={12}
                value={draft.familySize}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    familySize: Math.max(1, Math.min(12, Number(e.target.value) || 1)),
                  }))
                }
                className="w-20 rounded-lg border border-slate-300 px-3 py-1.5 text-center font-mono text-sm font-semibold text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none"
              />
            </div>

            <fieldset>
              <legend className="text-xs font-medium text-slate-600 mb-2">
                Vulnerable or Sensitive Members
              </legend>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <label className="flex items-center gap-2.5 rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 hover:bg-slate-50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.hasKids}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, hasKids: e.target.checked }))
                    }
                    className="h-4 w-4 rounded border-slate-300 accent-teal-700"
                  />
                  <span>Children / school-going kids</span>
                </label>

                <label className="flex items-center gap-2.5 rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 hover:bg-slate-50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.hasElderly}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, hasElderly: e.target.checked }))
                    }
                    className="h-4 w-4 rounded border-slate-300 accent-teal-700"
                  />
                  <span>Elderly adults (65+)</span>
                </label>

                <label className="flex items-center gap-2.5 rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 hover:bg-slate-50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.hasRespiratorySensitivity}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        hasRespiratorySensitivity: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded border-slate-300 accent-teal-700"
                  />
                  <span>Asthma or respiratory sensitivity</span>
                </label>

                <label className="flex items-center gap-2.5 rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 hover:bg-slate-50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.hasPets}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, hasPets: e.target.checked }))
                    }
                    className="h-4 w-4 rounded border-slate-300 accent-teal-700"
                  />
                  <span>Indoor pets</span>
                </label>
              </div>
            </fieldset>
          </div>

          {/* Lifestyle & Commute */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 border-t border-slate-200 pt-5">
            <div>
              <label
                htmlFor="work-mode-select"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Work Routine
              </label>
              <select
                id="work-mode-select"
                value={draft.workMode}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    workMode: e.target.value as WorkMode,
                  }))
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
              >
                <option value="wfh">Work from home</option>
                <option value="hybrid">Hybrid / mixed schedule</option>
                <option value="office_commute">Daily indoor office commute</option>
                <option value="outdoor_field">Outdoor / field work</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="commute-mode-select"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Primary Commute Mode
              </label>
              <select
                id="commute-mode-select"
                value={draft.commuteMode}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    commuteMode: e.target.value as CommuteMode,
                  }))
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
              >
                <option value="car">Personal car / cab</option>
                <option value="two_wheeler">Two-wheeler / scooter</option>
                <option value="public_transit">Metro / bus transit</option>
                <option value="walk_cycle">Walking / cycling</option>
                <option value="wfh">Minimal local travel</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="ventilation-select"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Home Exposure & Ventilation
              </label>
              <select
                id="ventilation-select"
                value={draft.homeVentilation}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    homeVentilation: e.target.value as HomeVentilation,
                  }))
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
              >
                <option value="road_facing_open">Road-facing / leaky windows</option>
                <option value="natural_cross">Quiet street / cross-ventilation</option>
                <option value="sealed_ac">Sealed apartment / split AC</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="cooking-select"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Cooking & Heating Setup
              </label>
              <select
                id="cooking-select"
                value={draft.cookingHeating}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    cookingHeating: e.target.value as CookingHeating,
                  }))
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
              >
                <option value="lpg_gas">LPG / piped gas stove</option>
                <option value="electric_induction">Electric / induction</option>
                <option value="space_heater">Gas stove + electric space heater</option>
                <option value="biomass_wood">Solid fuel / wood / coal heater</option>
              </select>
            </div>
          </div>

          {/* Budget & DIY Preference */}
          <div className="border-t border-slate-200 pt-5">
            <label
              htmlFor="budget-select"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Filtration & Action Budget Preference
            </label>
            <select
              id="budget-select"
              value={draft.budgetPreference}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  budgetPreference: e.target.value as BudgetPreference,
                }))
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
            >
              <option value="diy_low_cost">Low-cost / DIY hacks (box fan + MERV-13, sealing)</option>
              <option value="balanced">Balanced (1 bedroom purifier + behavioral swaps)</option>
              <option value="hepa_ready">HEPA-ready (dedicated True-HEPA & induction upgrades)</option>
            </select>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 transition-colors cursor-pointer"
            >
              Save Profile
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
