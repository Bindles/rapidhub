// Serves the static site. Social card URLs are absolute in the HTML.
export default {
  fetch(request, env) {
    return env.ASSETS.fetch(request);
  },
};
