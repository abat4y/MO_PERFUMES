import type { SVGAttributes } from 'react';

export default function AppLogoIcon(props: SVGAttributes<SVGElement>) {
    return (
        <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 2h4M12 2v4" />
            <rect x="8" y="6" width="8" height="4" rx="1" />
            <path d="M7 10h10l2.5 11a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 21L7 10z" />
            <circle cx="12" cy="16" r="2" />
        </svg>
    );
}
