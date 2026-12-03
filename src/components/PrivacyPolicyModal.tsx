import React from 'react';
import { X, ShieldCheck, ExternalLink } from 'lucide-react';

interface PrivacyPolicyModalProps {
  onClose: () => void;
}

export const PrivacyPolicyModal: React.FC<PrivacyPolicyModalProps> = ({ onClose }) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-3 sm:p-6 animate-modal-enter"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#0c0e17] border border-white/15 rounded-2xl p-5 sm:p-7 shadow-2xl text-stone-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
            <div>
              <h2 className="font-display text-xl font-bold text-white">Privacy Policy</h2>
              <p className="text-xs text-stone-400">Iron Fist III · Google Play Compliance</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Privacy Policy"
            className="min-w-[44px] min-h-[44px] rounded-lg bg-white/5 hover:bg-white/15 flex items-center justify-center text-stone-300 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4 py-4 text-xs sm:text-sm leading-relaxed text-stone-300">
          <section>
            <h3 className="font-semibold text-white mb-1">1. Local Data Storage</h3>
            <p>
              Iron Fist III stores your audio preferences, graphics quality settings, touch control
              options, match statistics, and earned Arena Gold locally on your device. No account
              registration is required, and we do not collect or transmit personal profiles to a
              private backend server.
            </p>
          </section>

          <section>
            <h3 className="font-semibold text-white mb-1">2. Advertising (Google AdMob)</h3>
            <p>
              On Android builds, Iron Fist III integrates Google AdMob to display optional rewarded
              video ads and non-intrusive menu banner ads. Google AdMob may collect device
              advertising identifiers (AAID), IP-derived approximate location, and ad interaction
              diagnostics in accordance with Google&apos;s Privacy Policy to prevent fraud and serve
              appropriate advertisements.
            </p>
          </section>

          <section>
            <h3 className="font-semibold text-white mb-1">3. Your Privacy Choices</h3>
            <p>
              You can opt out of personalized advertising at any time through your Android device
              settings under <strong>Settings &rarr; Google &rarr; Ads &rarr; Delete advertising ID</strong> or
              opt out of ad personalization. You can also erase all local game progress from the
              in-game Settings menu.
            </p>
          </section>

          <section>
            <h3 className="font-semibold text-white mb-1">4. Content &amp; Contact</h3>
            <p>
              Iron Fist III is a fictional martial arts tournament game designed with family-friendly
              sports combat aesthetics. For privacy questions or Google Play support inquiries,
              contact:{' '}
              <a
                href="mailto:islifeknowlage@gmail.com"
                className="text-amber-400 underline hover:text-amber-300"
              >
                islifeknowlage@gmail.com
              </a>
              .
            </p>
          </section>
        </div>

        <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
          <a
            href="/privacy-policy.html"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs text-sky-400 hover:text-sky-300"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Standalone Play Console Policy URL</span>
          </a>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-5 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 font-semibold text-xs cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
