import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: [
    "three",
    "@react-three/fiber",
    "@react-three/drei",
    "@livekit/components-react",
    "livekit-client",
  ],
};

export default nextConfig;
