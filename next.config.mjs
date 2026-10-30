/** Keep normal tree shaking and minification. Use one webpack build process
 * for a predictable local compiler lifecycle; gameplay and asset loading are
 * unchanged. Static-page generation may still use its own workers. */
const nextConfig={experimental:{webpackBuildWorker:false}};
export default nextConfig;
