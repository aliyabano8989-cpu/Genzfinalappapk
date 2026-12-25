/**
 * Central Google AdMob configuration for GENZGAME.
 * Replace the Google official sample unit IDs below with your production
 * AdMob IDs and switch IS_TESTING_ADS to false before publishing.
 */
export const ADMOB_APP_ID = "ca-app-pub-5277513146523543~1272371871";
export const ADMOB_APP_OPEN_ID = "ca-app-pub-5277513146523543/6684480655";
export const ADMOB_BANNER_ID = "ca-app-pub-5277513146523543/3887247722";
export const ADMOB_NATIVE_ID = "ca-app-pub-5277513146523543/7997562321";
export const ADMOB_INTERSTITIAL_ID = "ca-app-pub-5277513146523543/5562970673";
export const ADMOB_REWARDED_ID = "ca-app-pub-5277513146523543/9812518513";

export const IS_TESTING_ADS = true;

export const AD_CONFIG = {
  appId: ADMOB_APP_ID,
  appOpenId: ADMOB_APP_OPEN_ID,
  bannerId: ADMOB_BANNER_ID,
  nativeId: ADMOB_NATIVE_ID,
  interstitialId: ADMOB_INTERSTITIAL_ID,
  rewardedId: ADMOB_REWARDED_ID,
  isTesting: IS_TESTING_ADS
} as const;
