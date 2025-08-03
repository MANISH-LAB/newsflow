
import * as React from "react";

export function GooglePlayBadge(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={135}
      height={40}
      viewBox="0 0 135 40"
      xmlns="http://www.w3.org/2000/svg"
      xmlnsXlink="http://www.w3.org/1999/xlink"
      {...props}
    >
      <defs>
        <path
          id="a"
          d="M1.08 0v21.58L12.5 10.79z"
        />
        <path
          id="c"
          d="m1.08 21.58 7.35-7.35-4.1-4.1z"
        />
        <path
          id="d"
          d="M12.5 10.79 8.4 6.69l4.1-4.1z"
        />
        <path
          id="e"
          d="M12.5 10.79 4.43.72l-.33.33L12.5 10.8z"
        />
      </defs>
      <g fill="none" fillRule="evenodd">
        <path
          fill="#414141"
          d="M0 0h135v40H0z"
          rx={5}
        />
        <g transform="translate(14.28 9.32)">
          <mask id="b" fill="#fff">
            <use xlinkHref="#a" />
          </mask>
          <use fill="#FFD900" xlinkHref="#a" />
          <path
            fill="#FFC400"
            d="m12.5 10.79 4.49-2.6-1.57-1.56z"
            mask="url(#b)"
          />
          <mask id="f" fill="#fff">
            <use xlinkHref="#c" />
          </mask>
          <use fill="#F44336" xlinkHref="#c" />
          <path
            fill="#C1382E"
            d="m1.08 21.58-.96-1.12 8.3-8.31z"
            mask="url(#f)"
          />
          <mask id="g" fill="#fff">
            <use xlinkHref="#d" />
          </mask>
          <use fill="#4CAF50" xlinkHref="#d" />
          <path
            fill="#3E8941"
            d="m12.5 10.79 4.1-4.1 1.05 1.05z"
            mask="url(#g)"
          />
          <mask id="h" fill="#fff">
            <use xlinkHref="#e" />
          </mask>
          <use fill="#2196F3" xlinkHref="#e" />
          <path
            fill="#1874CD"
            d="m4.1.72-.96 1.13L12.5 11.2z"
            mask="url(#h)"
          />
        </g>
        <g fill="#FFF">
          <path
            d="M38.53 14.86c0-.52.01-.9.02-1.14h-7.6v2.52h4.5c-.2 1.02-.75 1.83-1.56 2.37-.58.38-1.3.58-2.18.58-1.93 0-3.6-1.15-4.2-2.73-.18-.46-.28-.96-.28-1.48s.1-1.02.28-1.48c.6-1.58 2.27-2.73 4.2-2.73 1.1 0 2.05.35 2.76 1.02l1.9-1.95c-1.1-1.08-2.6-1.74-4.66-1.74-2.85 0-5.26 1.5-6.5 3.73-.6.9-1 2.07-1 3.42s.4 2.5 1 3.4c1.24 2.24 3.65 3.74 6.5 3.74 2.87 0 5.4-1.6 6.3-4.28.2-.6.33-1.3.33-2.1zM58.34 23.3v-8.4c0-1.7-.93-2.52-2.3-2.52-1.1 0-1.8.6-2.16 1.2V23.3h-2.3V12.57h2.3v.8c.4-.66 1.25-1.07 2.1-1.07 1.83 0 2.94 1.13 2.94 3.2v7.8h-2.88zM71.7 12.56h2.2v10.74h-2.2zM43.7 12.56h2.2v10.74h-2.2z"
            opacity={0.54}
          />
          <path d="M49.6 12.1h-2.3v1.2h2.2c1.7 0 2.86 1.08 2.86 2.82s-1.15 2.8-2.86 2.8h-2.2v1.2h2.2c2.4 0 4.1-1.5 4.1-4s-1.7-4-4.1-4zM66.6 12.1h-2.1v1.2h2c1.7 0 2.8.97 2.8 2.7s-1.1 2.7-2.8 2.7h-2v1.2h2.1c2.3 0 4-1.4 4-3.9s-1.7-3.9-4-3.9z" />
          <text
            fontFamily="Roboto-Medium, Roboto"
            fontSize={10}
            fontWeight={400}
            letterSpacing={0.25}
          >
            <tspan x={42} y={10.5}>
              GET IT ON
            </tspan>
          </text>
          <text
            fontFamily="Roboto-Medium, Roboto"
            fontSize={16}
            fontWeight={400}
            letterSpacing={0.4}
          >
            <tspan x={42} y={26}>
              Google Play
            </tspan>
          </text>
        </g>
      </g>
    </svg>
  );
}
