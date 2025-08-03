
import * as React from "react";

export function AppleAppStoreBadge(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={120}
      height={40}
      viewBox="0 0 120 40"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <rect width="120" height="40" rx="5" fill="#000000" />
      <g fill="#FFFFFF" fontFamily="SF Pro Text, sans-serif" letterSpacing="0">
        <path
          d="M16.5,12.3c-1.6,0-3.3,1-4.1,2.8c-0.9,2-1.2,4.8-0.1,6.8c0.8,1.4,2.2,2.4,3.7,2.4c0.3,0,0.6-0.1,0.9-0.2c0.3-0.1,0.6-0.3,0.8-0.5c-0.2-0.1-2-1.2-2-3.8c0-2.4,1.8-3.5,2-3.6c-1.3-1.1-3.2-1-3.2-1ZM14.7,10.6c0.9-1.1,2.1-1.8,3.3-1.8c0.1,0,0.3,0,0.4,0c-1.2,0.8-2.1,2-2.4,3.2C15.6,11.5,15.1,11,14.7,10.6Z"
        />
        <text fontSize="10" fontWeight="400">
          <tspan x="36" y="16">Download on the</tspan>
        </text>
        <text fontSize="16" fontWeight="600">
          <tspan x="36" y="31">App Store</tspan>
        </text>
      </g>
    </svg>
  );
}
