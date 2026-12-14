/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async redirects() {
    return [
      { source: "/admin", destination: "/panel", permanent: true },
      { source: "/admin/:path*", destination: "/panel/:path*", permanent: true },
    ];
  },
  experimental: {
    serverComponentsExternalPackages: ["exceljs", "@prisma/client", "pdf-lib", "@pdf-lib/fontkit"],
    // Grafiki i fonty do PDF vouchera czytane z dysku w funkcjach serwera
    outputFileTracingIncludes: { "/api/**/*": ["./assets/voucher/**/*"], "/vouchery/**/*": ["./assets/voucher/**/*"] },
  },
};
export default nextConfig;
