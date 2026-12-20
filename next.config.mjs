/** @type {import('next').NextConfig} */
const nextConfig = {};

export default nextConfig;

// Développement local avec les liaisons Cloudflare (sans effet en production)
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
initOpenNextCloudflareForDev();
