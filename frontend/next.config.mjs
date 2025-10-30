/** @type {import('next').NextConfig} */
const isProd = process.env.NODE_ENV === 'production';
const basePath = process.env.BASE_PATH || '';

const nextConfig = {
  reactStrictMode: true,
  experimental: {
    typedRoutes: true,
  },
  // Enable static export for GitHub Pages
  output: 'export',
  images: {
    // Required for static export when using Next Image on GitHub Pages
    unoptimized: true,
  },
  // Use basePath/assetPrefix only in production builds
  basePath: isProd ? basePath : undefined,
  assetPrefix: isProd ? basePath : undefined,
  // Helpful for GitHub Pages to serve directory indexes
  trailingSlash: true,
};

export default nextConfig;


