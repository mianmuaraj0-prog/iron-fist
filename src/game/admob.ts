import { Capacitor } from '@capacitor/core';
import {
  AdMob,
  BannerAdOptions,
  BannerAdPosition,
  BannerAdSize,
  RewardAdOptions,
  RewardAdPluginEvents,
} from '@capacitor-community/admob';

// Google AdMob Official Android Test Ad Unit IDs.
// Override in .env for Play Store production builds.
const ANDROID_BANNER_ID =
  import.meta.env.VITE_ADMOB_BANNER_ID || 'ca-app-pub-3940256099942544/6300978111';
const ANDROID_REWARDED_ID =
  import.meta.env.VITE_ADMOB_REWARDED_ID || 'ca-app-pub-3940256099942544/5224354917';
const TEST_MODE = import.meta.env.VITE_ADMOB_TEST_MODE !== 'false';

export type RewardAdResult = {
  rewarded: boolean;
  source: 'native-admob' | 'web-preview';
  message: string;
};

class AdMobService {
  private initialized = false;
  private bannerVisible = false;
  private initPromise: Promise<void> | null = null;

  public isNativeAndroid(): boolean {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  }

  public async initialize(): Promise<void> {
    if (this.initialized) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      if (!this.isNativeAndroid()) {
        this.initialized = true;
        return;
      }
      try {
        await AdMob.initialize({
          initializeForTesting: TEST_MODE,
        });
        this.initialized = true;
      } catch {
        this.initialized = false;
      }
    })();

    return this.initPromise;
  }

  public async showBanner(): Promise<boolean> {
    await this.initialize();
    if (!this.isNativeAndroid()) {
      this.bannerVisible = true;
      return false;
    }
    if (this.bannerVisible) return true;
    try {
      const options: BannerAdOptions = {
        adId: ANDROID_BANNER_ID,
        adSize: BannerAdSize.ADAPTIVE_BANNER,
        position: BannerAdPosition.BOTTOM_CENTER,
        margin: 0,
        isTesting: TEST_MODE,
      };
      await AdMob.showBanner(options);
      this.bannerVisible = true;
      return true;
    } catch {
      return false;
    }
  }

  public async hideBanner(): Promise<void> {
    if (!this.bannerVisible) return;
    this.bannerVisible = false;
    if (!this.isNativeAndroid()) return;
    try {
      await AdMob.hideBanner();
    } catch {
      // Ignore if banner was not mounted
    }
  }

  public async showRewardedAd(
    openWebPreviewModal?: () => Promise<boolean>,
  ): Promise<RewardAdResult> {
    await this.initialize();

    if (!this.isNativeAndroid()) {
      if (openWebPreviewModal) {
        const completed = await openWebPreviewModal();
        return {
          rewarded: completed,
          source: 'web-preview',
          message: completed ? 'Test rewarded ad completed.' : 'Rewarded ad dismissed early.',
        };
      }
      return {
        rewarded: false,
        source: 'web-preview',
        message: 'Rewarded video requires native Android AdMob SDK.',
      };
    }

    try {
      let earned = false;
      const listener = await AdMob.addListener(
        RewardAdPluginEvents.Rewarded,
        () => {
          earned = true;
        },
      );

      const options: RewardAdOptions = {
        adId: ANDROID_REWARDED_ID,
        isTesting: TEST_MODE,
      };
      await AdMob.prepareRewardVideoAd(options);
      await AdMob.showRewardVideoAd();
      await listener.remove();

      return {
        rewarded: earned,
        source: 'native-admob',
        message: earned ? 'AdMob reward granted!' : 'Ad closed before reward.',
      };
    } catch {
      return {
        rewarded: false,
        source: 'native-admob',
        message: 'Ad unavailable right now. Check connection and try again.',
      };
    }
  }
}

export const adMobService = new AdMobService();
