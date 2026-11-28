const appJson = require("./app.json");

// GitHub Pages preview uses a subpath. Native Expo Go remains unchanged.
module.exports = ({ config }) => {
  const pageBuild = process.env.MONTSE_GITHUB_PAGES === "1";
  return {
    ...config,
    ...appJson.expo,
    experiments: {
      ...(appJson.expo.experiments || {}),
      ...(pageBuild ? { baseUrl: "/montse-glow" } : {}),
    },
  };
};
