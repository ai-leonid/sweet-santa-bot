'use client';

import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { setStoryPath } from './session';

type LinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string;
  children?: ReactNode;
};

export default function Link({ href, children, onClick, ...props }: LinkProps) {
  return (
    <a
      href={href}
      {...props}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        event.preventDefault();
        setStoryPath(href);
      }}
    >
      {children}
    </a>
  );
}
