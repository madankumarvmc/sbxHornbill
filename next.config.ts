import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // External packages for server-side compatibility
  // These packages need to run in Node.js environment, not bundled by Webpack
  serverExternalPackages: [
    'pdf-parse',
    'pdfjs-dist',
    '@napi-rs/canvas',
    'mammoth'
  ],
};

export default nextConfig;
