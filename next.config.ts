import type {NextConfig} from "next";
const security=[
  {key:"X-Content-Type-Options",value:"nosniff"},
  {key:"Referrer-Policy",value:"strict-origin-when-cross-origin"},
  {key:"X-Frame-Options",value:"SAMEORIGIN"},
];
const privateHeaders=[...security,{key:"Cache-Control",value:"private, no-store"}];
const nextConfig:NextConfig={
  serverExternalPackages:["pdf-parse","tesseract.js"],
  async headers(){return [
    {source:"/app/:path*",headers:privateHeaders},
    {source:"/login",headers:privateHeaders},
    {source:"/api/:path*",headers:privateHeaders},
  ];}
};
export default nextConfig;
