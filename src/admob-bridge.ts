import { Capacitor } from "@capacitor/core";
import {
  AdMob,
  AppOpenAdPluginEvents,
  BannerAdPosition,
  BannerAdSize,
  InterstitialAdPluginEvents,
  RewardAdPluginEvents
} from "@capacitor-community/admob";
import {
  AD_CONFIG,
  ADMOB_APP_ID,
  ADMOB_APP_OPEN_ID,
  ADMOB_BANNER_ID,
  ADMOB_INTERSTITIAL_ID,
  ADMOB_NATIVE_ID,
  ADMOB_REWARDED_ID,
  IS_TESTING_ADS
} from "./adConfig";

export interface GenzAdMobBridge {
  config: typeof AD_CONFIG;
  appId: string;
  isNative: boolean;
  init: () => Promise<boolean>;
  showRewarded: (descText?: string, onSuccess?: () => void, onFallback?: () => void) => Promise<boolean>;
  showInterstitial: (onClosed?: () => void, onFallback?: () => void) => Promise<boolean>;
  showAppOpen: (onClosed?: () => void) => Promise<boolean>;
  showBanner: () => Promise<boolean>;
  showMediumRectangle: (position?: BannerAdPosition) => Promise<boolean>;
  showMediumRectangleAt: (topMarginDp: number, slotKey: string) => Promise<boolean>;
  hideMediumRectangle: (restoreBottomBanner?: boolean) => Promise<void>;
  prepareMediumRectangle: () => Promise<boolean>;
  setGameplayActive: (active: boolean) => void;
  hideBanner: () => Promise<void>;
}

declare global {
  interface Window {
    __genzAdMob?: GenzAdMobBridge;
    __genzAdConfig?: typeof AD_CONFIG;
    triggerAndroidAd?: (onSuccess?: () => void, descText?: string) => void;
    __genzFallbackRewardedModal?: (descText: string, onSuccess?: () => void) => void;
  }
}

const isNative = (() => {
  try {
    return typeof Capacitor !== "undefined" && Capacitor.isNativePlatform();
  } catch {
    return false;
  }
})();

let initialized = false;
let initPromise: Promise<boolean> | null = null;
let bannerVisible = false;
let currentBannerMode: "none" | "adaptive" | "mrec" = "none";
let currentMrecSlot = "";
let currentMrecMargin = -1;
let mrecRequestToken = 0;
let gameplayActive = false;

async function initAdMob(): Promise<boolean> {
  if (initialized) return true;
  if (!isNative) return false;
  if (initPromise) return initPromise;
  initPromise = (async () => {
    try {
      await AdMob.initialize({
        initializeForTesting: IS_TESTING_ADS
      });
      initialized = true;
      return true;
    } catch {
      initialized = false;
      initPromise = null;
      return false;
    }
  })();
  return initPromise;
}

async function showRewarded(
  descText?: string,
  onSuccess?: () => void,
  onFallback?: () => void
): Promise<boolean> {
  if (!isNative) {
    if (onFallback) onFallback();
    else if (window.__genzFallbackRewardedModal) {
      window.__genzFallbackRewardedModal(descText || "Watch a short sponsored video ad.", onSuccess);
    }
    return false;
  }
  const ok = await initAdMob();
  if (!ok) {
    if (onFallback) onFallback();
    return false;
  }

  let rewarded = false;
  const listeners: Array<{ remove: () => Promise<void> | void }> = [];

  const cleanup = () => {
    while (listeners.length) {
      const h = listeners.pop();
      try {
        void h?.remove();
      } catch {
        // ignore
      }
    }
  };

  try {
    const rewardListener = await AdMob.addListener(RewardAdPluginEvents.Rewarded, () => {
      rewarded = true;
    });
    listeners.push(rewardListener);

    const dismissListener = await AdMob.addListener(RewardAdPluginEvents.Dismissed, () => {
      cleanup();
      if (rewarded && typeof onSuccess === "function") {
        onSuccess();
      }
    });
    listeners.push(dismissListener);

    const failListener = await AdMob.addListener(RewardAdPluginEvents.FailedToShow, () => {
      cleanup();
      if (onFallback) onFallback();
    });
    listeners.push(failListener);

    await AdMob.prepareRewardVideoAd({
      adId: ADMOB_REWARDED_ID,
      isTesting: IS_TESTING_ADS
    });
    await AdMob.showRewardVideoAd();
    return true;
  } catch {
    cleanup();
    if (onFallback) onFallback();
    return false;
  }
}

async function showInterstitial(onClosed?: () => void, onFallback?: () => void): Promise<boolean> {
  if (!isNative) {
    if (onFallback) onFallback();
    else if (onClosed) onClosed();
    return false;
  }
  const ok = await initAdMob();
  if (!ok) {
    if (onFallback) onFallback();
    return false;
  }

  const listeners: Array<{ remove: () => Promise<void> | void }> = [];
  const cleanup = () => {
    while (listeners.length) {
      const h = listeners.pop();
      try {
        void h?.remove();
      } catch {
        // ignore
      }
    }
  };

  try {
    const dismissListener = await AdMob.addListener(InterstitialAdPluginEvents.Dismissed, () => {
      cleanup();
      if (onClosed) onClosed();
    });
    listeners.push(dismissListener);

    const failListener = await AdMob.addListener(InterstitialAdPluginEvents.FailedToShow, () => {
      cleanup();
      if (onFallback) onFallback();
    });
    listeners.push(failListener);

    await AdMob.prepareInterstitial({
      adId: ADMOB_INTERSTITIAL_ID,
      isTesting: IS_TESTING_ADS
    });
    await AdMob.showInterstitial();
    return true;
  } catch {
    cleanup();
    if (onFallback) onFallback();
    return false;
  }
}

async function showAppOpen(onClosed?: () => void): Promise<boolean> {
  if (!isNative) return false;
  const ok = await initAdMob();
  if (!ok) return false;

  const listeners: Array<{ remove: () => Promise<void> | void }> = [];
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    while (listeners.length) {
      const h = listeners.pop();
      try {
        void h?.remove();
      } catch {
        // ignore
      }
    }
    if (typeof onClosed === "function") onClosed();
  };

  try {
    const closedListener = await AdMob.addListener(AppOpenAdPluginEvents.Closed, () => {
      finish();
    });
    listeners.push(closedListener);

    const failShowListener = await AdMob.addListener(AppOpenAdPluginEvents.FailedToShow, () => {
      finish();
    });
    listeners.push(failShowListener);

    await AdMob.loadAppOpen({ adId: ADMOB_APP_OPEN_ID });
    await AdMob.showAppOpen({ adId: ADMOB_APP_OPEN_ID });
    return true;
  } catch {
    while (listeners.length) {
      const h = listeners.pop();
      try {
        void h?.remove();
      } catch {
        // ignore
      }
    }
    return false;
  }
}

async function showBanner(): Promise<boolean> {
  if (!isNative) return false;
  try {
    const ok = await initAdMob();
    if (!ok) return false;
    if (bannerVisible && currentBannerMode === "adaptive") {
      try {
        await AdMob.resumeBanner();
        return true;
      } catch {
        bannerVisible = false;
        currentBannerMode = "none";
      }
    }
    if (currentBannerMode === "mrec") {
      try {
        await AdMob.removeBanner();
      } catch {
        // ignore
      }
    }
    await AdMob.showBanner({
      adId: ADMOB_BANNER_ID,
      adSize: BannerAdSize.ADAPTIVE_BANNER,
      position: BannerAdPosition.BOTTOM_CENTER,
      margin: 0,
      isTesting: IS_TESTING_ADS
    });
    bannerVisible = true;
    currentBannerMode = "adaptive";
    return true;
  } catch {
    bannerVisible = false;
    currentBannerMode = "none";
    return false;
  }
}

async function prepareMediumRectangle(): Promise<boolean> {
  if (!isNative) return false;
  try {
    const ok = await initAdMob();
    if (!ok) return false;
    await AdMob.prepareBanner({
      adId: ADMOB_NATIVE_ID,
      adSize: BannerAdSize.MEDIUM_RECTANGLE,
      position: BannerAdPosition.CENTER,
      margin: 0,
      isTesting: IS_TESTING_ADS
    });
    return true;
  } catch {
    return false;
  }
}

async function showMediumRectangle(position: BannerAdPosition = BannerAdPosition.CENTER): Promise<boolean> {
  if (!isNative) return false;
  try {
    const ok = await initAdMob();
    if (!ok) return false;
    if (currentBannerMode === "adaptive") {
      try {
        await AdMob.removeBanner();
      } catch {
        // ignore
      }
    }
    await AdMob.showBanner({
      adId: ADMOB_NATIVE_ID,
      adSize: BannerAdSize.MEDIUM_RECTANGLE,
      position,
      margin: 0,
      isTesting: IS_TESTING_ADS
    });
    bannerVisible = true;
    currentBannerMode = "mrec";
    return true;
  } catch {
    bannerVisible = false;
    currentBannerMode = "none";
    return false;
  }
}

async function showMediumRectangleAt(topMarginDp: number, slotKey: string): Promise<boolean> {
  if (!isNative || gameplayActive) return false;
  const margin = Math.max(0, Math.round(topMarginDp));
  const token = ++mrecRequestToken;
  try {
    const ok = await initAdMob();
    if (!ok || token !== mrecRequestToken || gameplayActive) return false;
    if (
      currentBannerMode === "mrec" &&
      currentMrecSlot === slotKey &&
      Math.abs(margin - currentMrecMargin) <= 24
    ) {
      if (!bannerVisible) {
        await AdMob.resumeBanner();
        bannerVisible = true;
      }
      return true;
    }
    if (currentBannerMode !== "none") {
      try {
        await AdMob.removeBanner();
      } catch {
        // ignore
      }
      bannerVisible = false;
      currentBannerMode = "none";
    }
    if (token !== mrecRequestToken || gameplayActive) return false;
    await AdMob.showBanner({
      adId: ADMOB_NATIVE_ID,
      adSize: BannerAdSize.MEDIUM_RECTANGLE,
      position: BannerAdPosition.TOP_CENTER,
      margin,
      isTesting: IS_TESTING_ADS
    });
    if (token !== mrecRequestToken || gameplayActive) {
      try {
        await AdMob.hideBanner();
      } catch {
        // ignore
      }
      return false;
    }
    bannerVisible = true;
    currentBannerMode = "mrec";
    currentMrecSlot = slotKey;
    currentMrecMargin = margin;
    return true;
  } catch {
    bannerVisible = false;
    currentBannerMode = "none";
    currentMrecSlot = "";
    currentMrecMargin = -1;
    return false;
  }
}

async function hideMediumRectangle(restoreBottomBanner = true): Promise<void> {
  mrecRequestToken++;
  if (!isNative) return;
  if (currentBannerMode === "mrec") {
    try {
      await AdMob.hideBanner();
    } catch {
      // ignore
    }
    bannerVisible = false;
    if (restoreBottomBanner && !gameplayActive) {
      try {
        await AdMob.removeBanner();
      } catch {
        // ignore
      }
      currentBannerMode = "none";
      currentMrecSlot = "";
      currentMrecMargin = -1;
      await showBanner();
    }
  }
}

function setGameplayActive(active: boolean): void {
  gameplayActive = Boolean(active);
  if (gameplayActive) {
    mrecRequestToken++;
  }
}

async function hideBanner(): Promise<void> {
  mrecRequestToken++;
  if (!isNative) return;
  try {
    await AdMob.hideBanner();
    bannerVisible = false;
  } catch {
    // ignore
  }
}

const bridge: GenzAdMobBridge = {
  config: AD_CONFIG,
  appId: ADMOB_APP_ID,
  isNative,
  init: initAdMob,
  showRewarded,
  showInterstitial,
  showAppOpen,
  showBanner,
  showMediumRectangle,
  showMediumRectangleAt,
  hideMediumRectangle,
  prepareMediumRectangle,
  setGameplayActive,
  hideBanner
};

window.__genzAdConfig = AD_CONFIG;
window.__genzAdMob = bridge;

// Wire native AdMob automatically on app start while keeping web preview neutral & policy-safe
if (isNative) {
  window.triggerAndroidAd = (onSuccess?: () => void, descText?: string) => {
    void showRewarded(descText, onSuccess, () => {
      if (window.__genzFallbackRewardedModal) {
        window.__genzFallbackRewardedModal(descText || "Watch a short sponsored video ad.", onSuccess);
      }
    });
  };
  void initAdMob().then((ok) => {
    if (ok) void showBanner();
  });
}

export {
  ADMOB_APP_ID,
  ADMOB_APP_OPEN_ID,
  ADMOB_BANNER_ID,
  ADMOB_NATIVE_ID,
  ADMOB_INTERSTITIAL_ID,
  ADMOB_REWARDED_ID
};
