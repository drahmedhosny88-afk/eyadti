/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@eyadti/core', '@eyadti/i18n', '@eyadti/mocks', '@eyadti/tokens', '@eyadti/types'],
  typedRoutes: false,
};
export default nextConfig;
