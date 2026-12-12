const { withAppBuildGradle } = require("expo/config-plugins");

/**
 * Expo config plugin to configure a dedicated Android `release` signingConfig
 * reading keystore credentials strictly from environment variables / CI secrets,
 * while preserving the separate `debug` signingConfig for local development.
 */
module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (mod) => {
    let contents = mod.modResults.contents;

    if (!contents.includes("PRAWN_RELEASE_STORE_FILE")) {
      const debugBlockEnd =
        /signingConfigs\s*\{\s*debug\s*\{[\s\S]*?\n\s*\}/m;
      contents = contents.replace(debugBlockEnd, (match) => {
        return `${match}
        release {
            def storeFilePath = System.getenv("PRAWN_RELEASE_STORE_FILE")
            if (storeFilePath) {
                storeFile file(storeFilePath)
                storePassword System.getenv("PRAWN_RELEASE_STORE_PASSWORD")
                keyAlias System.getenv("PRAWN_RELEASE_KEY_ALIAS")
                keyPassword System.getenv("PRAWN_RELEASE_KEY_PASSWORD")
            }
        }`;
      });

      contents = contents.replace(
        /(release\s*\{[\s\S]*?)signingConfig\s+signingConfigs\.debug/m,
        `$1if (System.getenv("PRAWN_RELEASE_STORE_FILE")) {
                signingConfig signingConfigs.release
            } else if (System.getenv("PRAWN_REQUIRE_RELEASE_SIGNING") == "true") {
                throw new GradleException("PRAWN_RELEASE_STORE_FILE must be set when PRAWN_REQUIRE_RELEASE_SIGNING=true")
            } else {
                signingConfig signingConfigs.debug
            }`
      );
    }

    mod.modResults.contents = contents;
    return mod;
  });
};
