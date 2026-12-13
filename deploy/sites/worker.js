// Serves the static RapidHub site from the Sites asset binding.
export default {
  fetch(request, env) {
    return env.ASSETS.fetch(request);
  },
};
