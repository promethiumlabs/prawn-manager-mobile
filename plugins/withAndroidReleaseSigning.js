const { withAppBuildGradle } = require("expo/config-plugins");

/**
 * Expo config plugin that adds an environment-driven `signingConfigs.release` block
 * while preserving the default `signingConfigs.debug` fallback for local builds.
 */
module.exports = function withAndroidReleaseSigning(config) {
  return withAppBuildGradle(config, (mod) => {
    if (mod.modResults.language !== "groovy") {
      return mod;
    }

    let contents = mod.modResults.contents;

    if (!contents.includes("PRAWN_RELEASE_STORE_FILE")) {
      const releaseConfigBlock = `
        release {
            if (System.getenv("PRAWN_RELEASE_STORE_FILE")) {
                storeFile file(System.getenv("PRAWN_RELEASE_STORE_FILE"))
                storePassword System.getenv("PRAWN_RELEASE_STORE_PASSWORD")
                keyAlias System.getenv("PRAWN_RELEASE_KEY_ALIAS")
                keyPassword System.getenv("PRAWN_RELEASE_KEY_PASSWORD")
            }
        }`;

      contents = contents.replace(
        /(signingConfigs\s*\{[\s\S]*?debug\s*\{[\s\S]*?\})/,
        `$1${releaseConfigBlock}`
      );

      contents = contents.replace(
        /(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?signingConfig\s+)signingConfigs\.debug/,
        `$1System.getenv("PRAWN_RELEASE_STORE_FILE") ? signingConfigs.release : signingConfigs.debug`
      );
    }

    mod.modResults.contents = contents;
    return mod;
  });
};
