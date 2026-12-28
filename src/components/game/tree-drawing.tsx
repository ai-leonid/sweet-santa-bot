'use client';

import { useId } from 'react';
import styles from './lobby-tree.module.css';

type TreeDrawingProps = {
  hasLights: boolean;
  hasStar: boolean;
  hasGifts: boolean;
};

export function TreeDrawing({ hasLights, hasStar, hasGifts }: TreeDrawingProps) {
  const uid = useId().replace(/:/g, '');
  const snowGrad = `${uid}-snow`;
  const trunkGrad = `${uid}-trunk`;
  const lightGlow = `${uid}-glow`;
  const goldBall = `${uid}-gold`;
  const redBall = `${uid}-red`;

  return (
    <svg className={styles.svg} viewBox="0 0 800 620" aria-hidden="true">
      <defs>
        <radialGradient id={lightGlow} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFFBE0" stopOpacity="1" />
          <stop offset="40%" stopColor="#FFD84D" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#FFB703" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={trunkGrad} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#693622" />
          <stop offset="50%" stopColor="#87482E" />
          <stop offset="100%" stopColor="#5E2F1D" />
        </linearGradient>
        <linearGradient id={snowGrad} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="65%" stopColor="#E7EFFA" />
          <stop offset="100%" stopColor="#C8D6EC" />
        </linearGradient>
        <radialGradient id={goldBall} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FFE066" />
          <stop offset="65%" stopColor="#F5B316" />
          <stop offset="100%" stopColor="#CC8208" />
        </radialGradient>
        <radialGradient id={redBall} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#F24B4B" />
          <stop offset="70%" stopColor="#D3222A" />
          <stop offset="100%" stopColor="#9C141A" />
        </radialGradient>
      </defs>

      <g>
        <ellipse cx="390" cy="579" rx="185" ry="10" fill="#DCE6F5" opacity="0.6" />
        <path
          d="M 218 580 C 245 568, 275 566, 298 558 C 325 548, 355 552, 385 568 C 415 552, 450 547, 485 557 C 515 565, 540 570, 565 580 Z"
          fill={`url(#${snowGrad})`}
        />
        <path d="M 275 578 C 308 564, 345 563, 382 574 C 425 562, 468 562, 515 578 Z" fill="#CFDDF2" opacity="0.55" />
      </g>

      <g>
        <path d="M 358 510 L 424 510 L 434 568 C 412 577, 372 577, 348 568 Z" fill={`url(#${trunkGrad})`} />
        <path d="M 358 510 L 424 510 L 427 528 C 402 536, 378 536, 355 528 Z" fill="#462012" opacity="0.65" />
      </g>

      <g>
        <path
          d="M 395 360 C 305 395, 195 438, 118 480 C 110 485, 116 498, 138 506 C 162 515, 192 516, 215 512 C 202 522, 192 530, 196 536 C 205 546, 265 548, 325 528 C 320 536, 324 542, 338 540 C 365 536, 388 525, 395 515 C 408 525, 435 538, 465 542 C 476 544, 482 538, 476 530 C 535 548, 592 544, 598 532 C 602 525, 592 518, 582 512 C 618 516, 658 504, 672 490 C 678 483, 668 474, 652 465 C 578 424, 482 390, 395 360 Z"
          fill="#166E3E"
        />
        <path
          d="M 118 484 C 155 508, 225 506, 260 498 C 228 524, 212 534, 200 536 C 218 546, 275 544, 325 528 C 322 536, 330 541, 344 539 C 370 534, 388 523, 395 515 C 408 525, 435 538, 465 542 C 476 544, 482 538, 476 530 C 535 548, 592 544, 598 532 C 600 526, 592 520, 582 512 C 618 516, 658 504, 672 490 C 640 500, 585 496, 535 485 C 470 502, 330 502, 260 486 C 210 495, 152 496, 118 484 Z"
          fill="#0E4E2B"
          opacity="0.75"
        />
        <path
          d="M 395 268 C 325 300, 232 332, 168 355 C 162 358, 166 370, 188 378 C 214 386, 245 384, 268 378 C 254 390, 246 402, 254 408 C 272 418, 332 408, 378 394 C 420 408, 485 418, 522 406 C 530 402, 525 390, 514 380 C 548 386, 588 378, 610 364 C 618 358, 612 348, 596 340 C 535 314, 458 290, 395 268 Z"
          fill="#1B7D47"
        />
        <path
          d="M 168 359 C 208 378, 255 376, 290 368 C 272 384, 258 398, 254 408 C 275 416, 332 408, 378 394 C 420 408, 485 418, 522 406 C 528 400, 522 390, 514 380 C 548 386, 588 378, 610 364 C 578 370, 530 368, 495 360 C 445 378, 345 378, 290 362 C 245 368, 198 368, 168 359 Z"
          fill="#115A32"
          opacity="0.7"
        />
        <path
          d="M 395 190 C 340 218, 268 242, 218 260 C 212 263, 216 274, 238 280 C 264 287, 295 284, 315 278 C 305 288, 302 298, 312 303 C 332 310, 370 302, 395 294 C 422 302, 464 310, 486 302 C 495 298, 492 288, 480 278 C 510 284, 542 276, 560 264 C 566 258, 560 248, 546 242 C 498 222, 442 204, 395 190 Z"
          fill="#208A4F"
        />
        <path
          d="M 218 264 C 254 278, 295 276, 322 270 C 310 282, 305 294, 312 303 C 332 310, 370 302, 395 294 C 422 302, 464 310, 486 302 C 493 296, 488 286, 480 278 C 510 284, 542 276, 560 264 C 532 270, 495 268, 465 260 C 425 274, 360 274, 320 262 C 282 268, 245 268, 218 264 Z"
          fill="#136337"
          opacity="0.65"
        />
        <path
          d="M 395 112 C 360 144, 310 176, 266 196 C 260 200, 264 210, 286 214 C 312 218, 338 214, 355 208 C 346 218, 348 226, 360 229 C 378 232, 390 228, 395 224 C 404 228, 422 232, 438 228 C 450 224, 452 216, 444 208 C 470 214, 502 210, 520 198 C 526 194, 520 185, 508 178 C 466 158, 424 134, 395 112 Z"
          fill="#249456"
        />
        <path
          d="M 266 200 C 298 212, 336 210, 358 204 C 350 214, 350 223, 360 229 C 378 232, 390 228, 395 224 C 404 228, 422 232, 438 228 C 448 224, 450 216, 444 208 C 470 214, 502 210, 520 198 C 494 202, 464 200, 438 194 C 412 204, 376 204, 352 196 C 322 202, 290 203, 266 200 Z"
          fill="#166D3D"
          opacity="0.55"
        />
      </g>

      <g>
        <path d="M 272 195 C 288 182, 308 176, 326 172 C 338 170, 348 166, 354 169 C 358 174, 344 185, 324 191 C 304 198, 282 201, 272 195 Z" fill={`url(#${snowGrad})`} />
        <path d="M 258 334 C 276 320, 302 314, 322 316 C 336 318, 342 325, 336 332 C 324 340, 292 343, 268 340 C 260 339, 255 337, 258 334 Z" fill={`url(#${snowGrad})`} />
        <path d="M 432 317 C 448 313, 466 315, 470 307 C 474 298, 488 294, 504 301 C 518 308, 528 318, 524 326 C 516 335, 482 335, 456 328 C 440 324, 428 320, 432 317 Z" fill={`url(#${snowGrad})`} />
        <path d="M 402 448 C 418 440, 432 432, 448 430 C 464 428, 478 438, 492 448 C 500 454, 496 462, 484 462 C 462 462, 430 460, 408 455 C 400 453, 398 450, 402 448 Z" fill={`url(#${snowGrad})`} />
        <path d="M 134 483 C 148 474, 166 472, 182 473 C 190 474, 188 481, 176 485 C 160 490, 140 491, 134 483 Z" fill={`url(#${snowGrad})`} />
      </g>

      {hasLights ? (
        <g className={styles.lights} fill="none" strokeLinecap="round">
          <path d="M 294 226 C 362 245, 442 268, 514 298" stroke="#E09F16" strokeWidth="7.5" />
          <path d="M 294 226 C 362 245, 442 268, 514 298" stroke="#FFD64D" strokeWidth="4" />
          <path d="M 522 325 C 536 355, 485 370, 415 382 C 335 396, 232 418, 160 456" stroke="#E09F16" strokeWidth="7.5" />
          <path d="M 522 325 C 536 355, 485 370, 415 382 C 335 396, 232 418, 160 456" stroke="#FFD64D" strokeWidth="4" />
          <line x1="428" y1="268" x2="428" y2="278" stroke="#F5B820" strokeWidth="3.5" />
          <line x1="354" y1="395" x2="354" y2="407" stroke="#F5B820" strokeWidth="3.5" />
          <line x1="400" y1="476" x2="400" y2="485" stroke="#F5B820" strokeWidth="3.5" />
          <circle cx="342" cy="229" r="15" fill={`url(#${lightGlow})`} stroke="none" />
          <circle cx="342" cy="229" r="6" fill="#FFF9C4" stroke="none" />
          <circle cx="428" cy="283" r="16" fill={`url(#${lightGlow})`} stroke="none" />
          <circle cx="428" cy="283" r="6.5" fill="#FFF9C4" stroke="none" />
          <circle cx="414" cy="368" r="16" fill={`url(#${lightGlow})`} stroke="none" />
          <circle cx="414" cy="368" r="6.5" fill="#FFF9C4" stroke="none" />
          <circle cx="274" cy="390" r="15" fill={`url(#${lightGlow})`} stroke="none" />
          <circle cx="274" cy="390" r="6" fill="#FFF9C4" stroke="none" />
          <circle cx="354" cy="412" r="16" fill={`url(#${lightGlow})`} stroke="none" />
          <circle cx="354" cy="412" r="6.5" fill="#FFF9C4" stroke="none" />
          <circle cx="400" cy="489" r="16" fill={`url(#${lightGlow})`} stroke="none" />
          <circle cx="400" cy="489" r="6.5" fill="#FFF9C4" stroke="none" />
          <circle cx="332" cy="515" r="16" fill={`url(#${lightGlow})`} stroke="none" />
          <circle cx="332" cy="515" r="6.5" fill="#FFF9C4" stroke="none" />
        </g>
      ) : null}

      <g>
        <circle cx="412" cy="225" r="13" fill={`url(#${goldBall})`} />
        <circle cx="408" cy="220" r="3.5" fill="#FFFFFF" opacity="0.55" />
        <circle cx="342" cy="322" r="14" fill={`url(#${redBall})`} />
        <circle cx="338" cy="317" r="3.8" fill="#FFFFFF" opacity="0.5" />
        <circle cx="492" cy="408" r="14" fill={`url(#${redBall})`} />
        <circle cx="488" cy="403" r="3.8" fill="#FFFFFF" opacity="0.5" />
      </g>

      {hasStar ? (
        <g className={styles.starGlow}>
          <g stroke="#F8BF26" strokeWidth="6.5" strokeLinecap="round">
            <line x1="305" y1="48" x2="319" y2="62" />
            <line x1="282" y1="82" x2="302" y2="88" />
            <line x1="293" y1="120" x2="309" y2="113" />
            <line x1="485" y1="48" x2="471" y2="62" />
            <line x1="508" y1="82" x2="488" y2="88" />
            <line x1="497" y1="120" x2="481" y2="113" />
          </g>
          <g transform="translate(395, 92)">
            <polygon points="0,-56 16,-19 56,-16 25,11 35,50 0,29 -35,50 -25,11 -56,-16 -16,-19" fill="#F5A615" stroke="#F5A615" strokeWidth="5" strokeLinejoin="round" />
            <polygon points="0,-56 0,0 -16,-19" fill="#FFF099" />
            <polygon points="-56,-16 0,0 -16,-19" fill="#FFE066" />
            <polygon points="0,-56 16,-19 0,0" fill="#FFCA28" />
            <polygon points="56,-16 16,-19 0,0" fill="#FFD54F" />
            <polygon points="-56,-16 -25,11 0,0" fill="#FFB81C" />
            <polygon points="-35,50 -25,11 0,0" fill="#FFCA28" />
            <polygon points="56,-16 25,11 0,0" fill="#F29F11" />
            <polygon points="35,50 25,11 0,0" fill="#FFA812" />
            <polygon points="35,50 0,29 0,0" fill="#E68A00" />
            <polygon points="-35,50 0,29 0,0" fill="#F29B0D" />
          </g>
          <path d="M 230 165 Q 232 176 241 178 Q 232 180 230 191 Q 228 180 219 178 Q 228 176 230 165 Z" fill="#F7BE2C" />
          <path d="M 170 269 Q 172.3 281.6 183.4 284 Q 172.3 286.4 170 299 Q 167.7 286.4 156.6 284 Q 167.7 281.6 170 269 Z" fill="#F7BE2C" />
          <path d="M 540 168 Q 541.5 176 548 178 Q 541.5 180 540 188 Q 538.5 180 532 178 Q 538.5 176 540 168 Z" fill="#F7BE2C" />
          <path d="M 608 280 Q 610.1 291.4 620.2 294 Q 610.1 296.6 608 308 Q 605.9 296.6 595.8 294 Q 605.9 291.4 608 280 Z" fill="#F7BE2C" />
          <polygon points="422,158 429,166 422,174 415,166" fill="#FFE066" />
          <circle cx="234" cy="322" r="3.5" fill="#FFE066" />
          <polygon points="615,468 620,473 615,478 610,473" fill="#FFE066" />
        </g>
      ) : (
        <circle cx="395" cy="112" r="10" fill={`url(#${snowGrad})`} />
      )}

      {hasGifts ? (
        <g>
          <rect x="292" y="528" width="46" height="30" rx="4" fill="#C42357" />
          <rect x="311" y="528" width="8" height="30" fill="#F5B316" />
          <rect x="300" y="520" width="30" height="12" rx="3" fill="#F5B316" />
          <rect x="368" y="536" width="40" height="24" rx="4" fill="#166E3E" />
          <rect x="384" y="536" width="8" height="24" fill="#F5B316" />
          <rect x="374" y="528" width="28" height="10" rx="3" fill="#C42357" />
          <rect x="448" y="528" width="46" height="30" rx="4" fill="#F5B316" />
          <rect x="467" y="528" width="8" height="30" fill="#C42357" />
          <rect x="456" y="520" width="30" height="12" rx="3" fill="#C42357" />
        </g>
      ) : null}
    </svg>
  );
}
