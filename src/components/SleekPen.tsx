import React, { forwardRef, useId } from 'react';
import { getInkOption } from '../engine/inkRenderer';
import { InkId, PenModelId } from '../engine/types';

interface PenArtworkProps {
  penModel: PenModelId;
  inkId: InkId;
  idPrefix: string;
}

/**
 * Museum-grade vector artwork for all 6 luxury writing instruments.
 * Every model anchors its exact writing contact tip strictly at (0, 0).
 */
function PenArtwork({ penModel, inkId, idPrefix }: PenArtworkProps) {
  const ink = getInkOption(inkId);
  const g = (name: string) => `${idPrefix}-${name}`;

  // 1. IMPERIAL GOTHIC — Sterling filigree, garnet cabochon finial & 1.8mm broad chisel nib
  if (penModel === 'gothic') {
    return (
      <>
        <defs>
          <linearGradient id={g('gothSilver')} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#F8FAFC" />
            <stop offset="22%" stopColor="#DCE2EC" />
            <stop offset="48%" stopColor="#8E96A8" />
            <stop offset="76%" stopColor="#C4CCD8" />
            <stop offset="100%" stopColor="#4A5161" />
          </linearGradient>
          <linearGradient id={g('gothNib')} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFF8E2" />
            <stop offset="26%" stopColor="#E6CA84" />
            <stop offset="52%" stopColor="#A9853E" />
            <stop offset="80%" stopColor="#DFC076" />
            <stop offset="100%" stopColor="#6B501C" />
          </linearGradient>
          <linearGradient id={g('gothObsidian')} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#26252E" />
            <stop offset="18%" stopColor="#424050" />
            <stop offset="36%" stopColor="#1B1A22" />
            <stop offset="70%" stopColor="#0E0D13" />
            <stop offset="92%" stopColor="#292734" />
            <stop offset="100%" stopColor="#0B0A0F" />
          </linearGradient>
          <radialGradient id={g('gothGarnet')} cx="35%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#F43F5E" />
            <stop offset="42%" stopColor="#9F1239" />
            <stop offset="100%" stopColor="#3B0718" />
          </radialGradient>
        </defs>

        {/* Wet ink sheen at the angled broad-edge chisel tip (0, 0) */}
        <path d="M -0.4 -1.3 L 2.2 -1.6 L 2.2 1.6 L -0.4 1.3 Z" fill={ink.color} opacity="0.95" />

        {/* 1.8mm Broad-Edge Chisel Calligraphy Nib (x = 0 to 34) */}
        <path
          d="M 0.2 -1.35 L 5.5 -2.2 C 11.5 -3.7 18.5 -5.1 25 -4.9 L 34 -4.5 L 34 4.5 L 25 4.9 C 18.5 5.1 11.5 3.7 5.5 2.2 L 0.2 1.35 Z"
          fill={`url(#${g('gothNib')})`}
        />
        {/* Rhodium gothic accent shoulders */}
        <path
          d="M 8 -2.1 C 14 -3.6 22 -4.0 31 -3.8 L 31 -2.5 C 22 -2.7 15 -2.4 9 -1.4 Z"
          fill={`url(#${g('gothSilver')})`}
          opacity="0.9"
        />
        <path
          d="M 8 2.1 C 14 3.6 22 4.0 31 3.8 L 31 2.5 C 22 2.7 15 2.4 9 1.4 Z"
          fill={`url(#${g('gothSilver')})`}
          opacity="0.65"
        />
        {/* Capillary ink slit & gothic pointed-arch breather cutout */}
        <line x1="0.8" y1="0" x2="18.8" y2="0" stroke={ink.color} strokeWidth="0.85" />
        <path d="M 18.5 0 L 21.2 -1.6 L 23.4 0 L 21.2 1.6 Z" fill="#1C1924" />
        <path
          d="M 1.5 -1.1 C 8 -2.4 15 -4.1 23 -4.2 L 32 -4.0"
          fill="none"
          stroke="#FFFDF0"
          strokeWidth="0.65"
          strokeOpacity="0.85"
        />

        {/* Fluted Oxidized-Silver Gothic Grip Section (x = 32 to 82) */}
        <path
          d="M 32 -4.5 C 38 -5.4 52 -6.5 82 -7.2 L 82 7.2 C 52 6.5 38 5.4 32 4.5 C 34 1.8 34 -1.8 32 -4.5 Z"
          fill={`url(#${g('gothObsidian')})`}
        />
        {/* Cathedral collar ring & stepped sterling-silver bands */}
        <rect x="33.5" y="-4.7" width="3.2" height="9.4" fill={`url(#${g('gothSilver')})`} />
        <rect x="76" y="-7.2" width="2.4" height="14.4" fill={`url(#${g('gothSilver')})`} />
        <rect x="78.4" y="-7.3" width="3.8" height="14.6" fill={ink.collarAccent} />
        <rect x="82.2" y="-7.35" width="2.6" height="14.7" fill={`url(#${g('gothSilver')})`} />
        {/* Gothic filigree arches along grip */}
        <path
          d="M 41 -4.9 Q 54 -5.7 73 -6.2 M 41 0 L 73 0 M 41 4.9 Q 54 5.7 73 6.2"
          fill="none"
          stroke="#CBD5E1"
          strokeOpacity="0.28"
          strokeWidth="0.7"
        />

        {/* Faceted Obsidian Barrel with Sterling Cathedral Filigree Overlay (x = 84.8 to 256) */}
        <path
          d="M 84.8 -7.35 C 120 -7.65 186 -7.45 244 -6.6 C 254 -6.3 262 -4.4 264 -2.2 L 264 2.2 C 262 4.4 254 6.3 244 6.6 C 186 7.45 120 7.65 84.8 7.35 Z"
          fill={`url(#${g('gothObsidian')})`}
        />
        {/* Engraved Sterling-Silver Gothic Lancet Arch & Diamond Filigree Lattice */}
        <path
          d="M 92 -6.5 L 106 -3.2 L 120 -6.5 L 134 -3.2 L 148 -6.5 L 162 -3.2 L 176 -6.4 L 190 -3.2 L 204 -6.3 L 218 -3.1 L 232 -6.0"
          fill="none"
          stroke={`url(#${g('gothSilver')})`}
          strokeWidth="1.05"
          strokeOpacity="0.82"
          strokeLinejoin="round"
        />
        <path
          d="M 92 6.5 L 106 3.2 L 120 6.5 L 134 3.2 L 148 6.5 L 162 3.2 L 176 6.4 L 190 3.2 L 204 6.3 L 218 3.1 L 232 6.0"
          fill="none"
          stroke={`url(#${g('gothSilver')})`}
          strokeWidth="1.05"
          strokeOpacity="0.58"
          strokeLinejoin="round"
        />
        {/* Center spine filigree diamonds */}
        {[99, 127, 155, 183, 211].map((cx) => (
          <path
            key={cx}
            d={`M ${cx - 5.5} 0 L ${cx} -2.4 L ${cx + 5.5} 0 L ${cx} 2.4 Z`}
            fill="none"
            stroke={`url(#${g('gothSilver')})`}
            strokeWidth="0.9"
            strokeOpacity="0.72"
          />
        ))}
        {/* Ornate central sterling band */}
        <rect x="150" y="-7.5" width="5.2" height="15" fill={`url(#${g('gothSilver')})`} />
        <line x1="152.6" y1="-7.5" x2="152.6" y2="7.5" stroke="#1E1B28" strokeWidth="1.1" />
        {/* Specular lacquer glint */}
        <path
          d="M 88 -4.7 C 138 -5.0 198 -4.8 242 -4.0"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.32"
          strokeWidth="1.4"
          strokeLinecap="round"
        />

        {/* Gothic Crown Bezel & Faceted Garnet Cabochon Finial */}
        <path
          d="M 248 -6.3 L 258 -5.8 L 263 -3.5 L 263 3.5 L 258 5.8 L 248 6.3 Z"
          fill={`url(#${g('gothSilver')})`}
        />
        <path
          d="M 262 -3.7 C 268 -3.6 272 -1.9 272 0 C 272 1.9 268 3.6 262 3.7 Z"
          fill={`url(#${g('gothGarnet')})`}
        />
        <ellipse cx="266.2" cy="-1.2" rx="2.1" ry="0.9" fill="#FFF1F2" fillOpacity="0.55" />

        {/* Clip cast shadow */}
        <path d="M 164 -6.9 L 248 -6.1 L 248 -4.7 L 164 -5.5 Z" fill="#07060B" fillOpacity="0.55" />
        {/* Sculpted Gothic Sword/Fleur-de-lis Clip */}
        <path
          d="M 251 -6.2 L 172 -8.2 L 164 -9.7 L 158 -9.1 L 164 -8.2 L 161 -7.5 L 172 -10.3 L 247 -8.9 C 251.5 -8.8 253.5 -7.8 252.5 -6.2 Z"
          fill={`url(#${g('gothSilver')})`}
        />
        <line
          x1="170"
          y1="-9.6"
          x2="248"
          y2="-8.2"
          stroke="#FFFFFF"
          strokeOpacity="0.8"
          strokeWidth="0.7"
          strokeLinecap="round"
        />
      </>
    );
  }

  // 2. SOVEREIGN THICK FOUNTAIN — Oversized Montblanc-149 cigar-torpedo precious resin & 18k two-tone nib
  if (penModel === 'meister') {
    return (
      <>
        <defs>
          <linearGradient id={g('mGold')} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFF7DB" />
            <stop offset="24%" stopColor="#F0D284" />
            <stop offset="52%" stopColor="#B88E38" />
            <stop offset="80%" stopColor="#E6C672" />
            <stop offset="100%" stopColor="#775719" />
          </linearGradient>
          <linearGradient id={g('mRhodium')} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="35%" stopColor="#DDE3EE" />
            <stop offset="70%" stopColor="#8E97A8" />
            <stop offset="100%" stopColor="#5D6575" />
          </linearGradient>
          <linearGradient id={g('mResin')} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#2A2F3A" />
            <stop offset="14%" stopColor="#5A6375" />
            <stop offset="25%" stopColor="#212630" />
            <stop offset="55%" stopColor="#0E1016" />
            <stop offset="82%" stopColor="#080A0E" />
            <stop offset="94%" stopColor="#2A303D" />
            <stop offset="100%" stopColor="#0D1016" />
          </linearGradient>
          <linearGradient id={g('mInkWindow')} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.45" />
            <stop offset="32%" stopColor={ink.collarAccent} stopOpacity="0.95" />
            <stop offset="68%" stopColor={ink.color} stopOpacity="1" />
            <stop offset="100%" stopColor="#090B10" stopOpacity="0.85" />
          </linearGradient>
        </defs>

        {/* Wet iridium tipping sphere strictly at (0, 0) */}
        <circle cx="0.5" cy="0" r="1.45" fill={ink.color} />
        <circle cx="1.0" cy="-0.35" r="0.5" fill="#FFFFFF" fillOpacity="0.8" />

        {/* Commanding Oversized 18k Two-Tone Gold & Rhodium Nib (x = 0.5 to 38) */}
        <path
          d="M 0.5 0 C 6.5 -1.4 13 -3.8 19.5 -5.0 C 26 -5.8 31.5 -5.2 38 -4.9 L 38 4.9 C 31.5 5.2 26 5.8 19.5 5.0 C 13 3.8 6.5 1.4 0.5 0 Z"
          fill={`url(#${g('mGold')})`}
        />
        {/* Rhodium inlaid baroque scroll mask */}
        <path
          d="M 10.5 -2.1 C 16.5 -3.7 24.5 -4.1 34 -3.8 L 34 -1.9 C 25.5 -2.2 18 -2.1 12 -1.2 Z"
          fill={`url(#${g('mRhodium')})`}
          opacity="0.92"
        />
        <path
          d="M 10.5 2.1 C 16.5 3.7 24.5 4.1 34 3.8 L 34 1.9 C 25.5 2.2 18 2.1 12 1.2 Z"
          fill={`url(#${g('mRhodium')})`}
          opacity="0.72"
        />
        {/* Slit & heart-shaped breather hole */}
        <line x1="1.2" y1="0" x2="21.5" y2="0" stroke={ink.color} strokeWidth="0.85" />
        <circle cx="22.8" cy="0" r="1.45" fill="#181512" />
        <path
          d="M 1.8 -0.35 C 8 -2.1 15.5 -4.2 22 -4.7 C 28 -5.0 33 -4.6 37 -4.5"
          fill="none"
          stroke="#FFFDF2"
          strokeWidth="0.7"
          strokeOpacity="0.85"
        />

        {/* Generous Contoured Precious-Resin Grip Section (x = 36 to 84) */}
        <path
          d="M 35.5 -4.9 C 41 -5.8 56 -7.2 84 -8.2 L 84 8.2 C 56 7.2 41 5.8 35.5 4.9 C 37.8 2.2 37.8 -2.2 35.5 -4.9 Z"
          fill={`url(#${g('mResin')})`}
        />
        {/* Gold collar at nib end */}
        <rect x="36.2" y="-5.1" width="2.1" height="10.2" fill={`url(#${g('mGold')})`} />
        {/* Luminous striped ink-view window */}
        <rect x="84" y="-8.25" width="1.8" height="16.5" fill={`url(#${g('mGold')})`} />
        <rect x="85.8" y="-8.3" width="6.2" height="16.6" fill={`url(#${g('mInkWindow')})`} />
        <rect x="86.4" y="-6.0" width="5.0" height="1.9" rx="0.6" fill="#FFFFFF" fillOpacity="0.4" />
        <rect x="92" y="-8.35" width="2.0" height="16.7" fill={`url(#${g('mGold')})`} />

        {/* Oversized Thick Cigar-Torpedo Barrel (y = ±8.8 — unmistakably thick luxury silhouette) */}
        <path
          d="M 94 -8.35 C 128 -9.1 192 -9.0 242 -7.7 C 260 -7.1 274 -4.2 274 0 C 274 4.2 260 7.1 242 7.7 C 192 9.0 128 9.1 94 8.35 Z"
          fill={`url(#${g('mResin')})`}
        />
        {/* Deep mirror-gloss precious resin highlight ribbon */}
        <path
          d="M 97 -5.6 C 142 -6.2 198 -6.0 248 -4.8"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.34"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
        <path
          d="M 100 6.8 C 148 7.3 200 7.1 246 5.9"
          fill="none"
          stroke="#CBD5E1"
          strokeOpacity="0.16"
          strokeWidth="1.0"
          strokeLinecap="round"
        />

        {/* Signature Triple 24k Gold Cap Rings */}
        <rect x="150" y="-8.95" width="1.7" height="17.9" fill={`url(#${g('mGold')})`} />
        <rect x="153.2" y="-9.0" width="4.4" height="18.0" fill={`url(#${g('mGold')})`} />
        <rect x="159.1" y="-8.95" width="1.7" height="17.9" fill={`url(#${g('mGold')})`} />

        {/* Pearl-ivory star-dome finial */}
        <path
          d="M 267 -4.2 C 271.5 -3.1 274 -1.6 274 0 C 274 1.6 271.5 3.1 267 4.2 Z"
          fill="#F8FAFC"
          opacity="0.92"
        />
        <rect x="256" y="-6.6" width="2.2" height="13.2" fill={`url(#${g('mGold')})`} />

        {/* Clip cast shadow */}
        <path d="M 168 -8.2 L 254 -7.1 L 254 -5.5 L 168 -6.6 Z" fill="#040508" fillOpacity="0.58" />

        {/* Sculpted Heirloom 24k Gold Clip with teardrop tip */}
        <path
          d="M 257 -6.8 L 173 -9.4 C 166.5 -9.6 164 -10.5 164 -11.4 C 164 -12.4 167 -13.0 173.5 -12.8 L 253 -10.3 C 258 -10.1 260.2 -8.8 259.2 -6.8 Z"
          fill={`url(#${g('mGold')})`}
        />
        <path
          d="M 169 -11.8 L 254 -9.5"
          fill="none"
          stroke="#FFFDF2"
          strokeWidth="0.9"
          strokeOpacity="0.88"
          strokeLinecap="round"
        />
      </>
    );
  }

  // 3. HERITAGE FEATHER QUILL — Hand-cut ivory shaft, gold-wire collar & sweeping layered goose plume
  if (penModel === 'quill') {
    return (
      <>
        <defs>
          <linearGradient id={g('qShaft')} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFDF8" />
            <stop offset="30%" stopColor="#F5EFE0" />
            <stop offset="68%" stopColor="#D7CCB7" />
            <stop offset="100%" stopColor="#A69980" />
          </linearGradient>
          <linearGradient id={g('qPlumeTop')} x1="0%" y1="0%" x2="100%" y2="15%">
            <stop offset="0%" stopColor="#F8F5EE" />
            <stop offset="38%" stopColor="#FFFDF9" />
            <stop offset="72%" stopColor="#E6DFD1" />
            <stop offset="92%" stopColor="#B8AFA0" />
            <stop offset="100%" stopColor="#6D665C" />
          </linearGradient>
          <linearGradient id={g('qPlumeBot')} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#EBE5D8" />
            <stop offset="48%" stopColor="#F7F3EA" />
            <stop offset="82%" stopColor="#CFC6B5" />
            <stop offset="100%" stopColor="#7C7468" />
          </linearGradient>
          <linearGradient id={g('qGoldWrap')} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFF6D6" />
            <stop offset="30%" stopColor="#E4C170" />
            <stop offset="62%" stopColor="#A57E2E" />
            <stop offset="100%" stopColor="#694E18" />
          </linearGradient>
        </defs>

        {/* Ink-dipped hand-cut quill tip strictly at (0, 0) */}
        <path d="M 0 0 C 4 -1.0 10 -2.1 16 -2.4 L 16 2.4 C 10 2.1 4 1.0 0 0 Z" fill={ink.color} opacity="0.92" />

        {/* Translucent Hand-Cut Calamus Shaft & Nib Scoop (x = 1 to 88) */}
        <path
          d="M 1.5 -0.3 C 8 -1.5 17 -2.7 28 -3.1 L 88 -3.4 L 88 3.4 L 28 3.1 C 17 2.7 8 1.5 1.5 0.3 Z"
          fill={`url(#${g('qShaft')})`}
          opacity="0.94"
        />
        {/* Inked cut nib hollow & capillary slit */}
        <path
          d="M 1.2 0 L 16.5 -1.3 C 19 -0.6 19 0.6 16.5 1.3 Z"
          fill={ink.color}
          opacity="0.85"
        />
        <line x1="0.8" y1="0" x2="22" y2="0" stroke={ink.wetColor} strokeWidth="0.7" />
        <circle cx="22.8" cy="0" r="0.85" fill={ink.color} opacity="0.7" />

        {/* Antique Gold-Wire & Silk Thread Collar Binding (x = 58 to 88) */}
        <path
          d="M 58 -3.5 L 88 -3.7 L 88 3.7 L 58 3.5 Z"
          fill={`url(#${g('qGoldWrap')})`}
        />
        {/* Silk ink-color accent wrap */}
        <rect x="65" y="-3.65" width="12" height="7.3" fill={ink.collarAccent} opacity="0.92" />
        {/* Fine gold wire turns */}
        {[60, 62.5, 79, 81.5, 84, 86.5].map((wx) => (
          <line
            key={wx}
            x1={wx}
            y1="-3.7"
            x2={wx}
            y2="3.7"
            stroke="#593F10"
            strokeOpacity="0.45"
            strokeWidth="0.7"
          />
        ))}
        <line
          x1="59"
          y1="-2.1"
          x2="87"
          y2="-2.2"
          stroke="#FFFDF0"
          strokeOpacity="0.65"
          strokeWidth="0.9"
          strokeLinecap="round"
        />

        {/* Sweeping Organic Goose-Feather Plume — Upper Vane (with authentic feather notches) */}
        <path
          d="M 88 -3.1
             C 102 -10.5 122 -17.5 144 -20.5
             L 140 -14.2 L 151 -21.2
             C 175 -23.5 202 -22.2 224 -18.5
             L 218 -13.2 L 231 -17.2
             C 252 -13.8 272 -8.2 288 -2.8
             C 271 -2.2 232 -2.6 184 -2.8
             C 142 -3.0 108 -3.0 88 -3.1 Z"
          fill={`url(#${g('qPlumeTop')})`}
          stroke="#C7BEB0"
          strokeWidth="0.45"
        />

        {/* Sweeping Goose-Feather Plume — Lower Vane */}
        <path
          d="M 88 3.1
             C 104 8.2 126 12.2 152 13.6
             L 148 9.2 L 159 13.8
             C 186 14.5 216 12.2 242 7.8
             L 237 4.4 L 248 6.8
             C 264 4.0 278 0.8 288 -2.8
             C 268 -1.2 228 0.5 182 1.8
             C 140 2.7 108 3.0 88 3.1 Z"
          fill={`url(#${g('qPlumeBot')})`}
          stroke="#BFB5A6"
          strokeWidth="0.45"
        />

        {/* Delicate Individual Feather Barb Striations (Upper & Lower) */}
        {[
          [102, -3, 118, -14],
          [116, -3, 134, -18],
          [130, -3, 148, -19.5],
          [148, -3, 168, -21.5],
          [166, -3, 186, -21.2],
          [184, -3, 204, -19.8],
          [202, -3, 222, -17.5],
          [222, -3, 240, -14.5],
          [242, -3, 258, -10.5],
          [258, -3, 272, -6.5],
        ].map(([x1, y1, x2, y2], idx) => (
          <line
            key={`u-${idx}`}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke="#ABA08E"
            strokeOpacity="0.42"
            strokeWidth="0.65"
            strokeLinecap="round"
          />
        ))}
        {[
          [106, 2.5, 122, 10],
          [124, 2.2, 142, 12.4],
          [144, 1.8, 164, 13.2],
          [166, 1.4, 186, 12.8],
          [188, 0.8, 208, 11.2],
          [210, 0.2, 228, 9.0],
          [232, -0.6, 248, 6.2],
        ].map(([x1, y1, x2, y2], idx) => (
          <line
            key={`l-${idx}`}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke="#A39886"
            strokeOpacity="0.38"
            strokeWidth="0.6"
            strokeLinecap="round"
          />
        ))}

        {/* Luminous Curved Central Rachis Spine */}
        <path
          d="M 86 0 C 138 -0.2 214 -1.0 284 -2.8"
          fill="none"
          stroke={`url(#${g('qShaft')})`}
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <path
          d="M 86 -0.6 C 138 -0.8 214 -1.6 278 -3.0"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.8"
          strokeWidth="0.85"
          strokeLinecap="round"
        />
      </>
    );
  }

  // 4. BAUHAUS ARCHITECTURAL — Hexagonal matte-gunmetal & machined brass drafter with 0.35mm needle & sight window
  if (penModel === 'architect') {
    return (
      <>
        <defs>
          <linearGradient id={g('archSteel')} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="28%" stopColor="#E1E7F0" />
            <stop offset="62%" stopColor="#8C96A8" />
            <stop offset="100%" stopColor="#525B6C" />
          </linearGradient>
          <linearGradient id={g('archBrass')} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FBF0CD" />
            <stop offset="22%" stopColor="#E1C27A" />
            <stop offset="52%" stopColor="#AA8740" />
            <stop offset="82%" stopColor="#D3B166" />
            <stop offset="100%" stopColor="#6D531E" />
          </linearGradient>
          <linearGradient id={g('archSlate')} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#353B47" />
            <stop offset="20%" stopColor="#4F5768" />
            <stop offset="40%" stopColor="#262B35" />
            <stop offset="72%" stopColor="#161920" />
            <stop offset="90%" stopColor="#2B303B" />
            <stop offset="100%" stopColor="#0F1218" />
          </linearGradient>
        </defs>

        {/* Razor 0.35mm Technical Needle Tip & Ink Micro-Bead strictly at (0, 0) */}
        <circle cx="0.35" cy="0" r="0.8" fill={ink.color} />
        <rect x="0.7" y="-0.48" width="10.8" height="0.96" fill={`url(#${g('archSteel')})`} />

        {/* Double-Stepped Drafting Cone (x = 11.5 to 41) */}
        <rect x="11.5" y="-1.35" width="4.5" height="2.7" fill={`url(#${g('archSteel')})`} />
        <rect x="16" y="-2.25" width="4.2" height="4.5" fill={`url(#${g('archBrass')})`} />
        <path d="M 20.2 -2.25 L 41 -5.6 L 41 5.6 L 20.2 2.25 Z" fill={`url(#${g('archSteel')})`} />
        <line
          x1="21"
          y1="-1.5"
          x2="40"
          y2="-3.6"
          stroke="#FFFFFF"
          strokeOpacity="0.8"
          strokeWidth="0.75"
        />

        {/* Machined Diamond-Knurled Raw Brass Grip Section (x = 41 to 96) */}
        <rect x="41" y="-5.85" width="55" height="11.7" rx="0.5" fill={`url(#${g('archBrass')})`} />
        {Array.from({ length: 13 }).map((_, i) => {
          const x = 44.5 + i * 4.0;
          return (
            <g key={i}>
              <line
                x1={x}
                y1="-5.5"
                x2={x + 2.4}
                y2="5.5"
                stroke="#4D3910"
                strokeOpacity="0.28"
                strokeWidth="0.65"
              />
              <line
                x1={x + 2.4}
                y1="-5.5"
                x2={x}
                y2="5.5"
                stroke="#4D3910"
                strokeOpacity="0.22"
                strokeWidth="0.65"
              />
            </g>
          );
        })}
        <line
          x1="43"
          y1="-3.5"
          x2="94"
          y2="-3.5"
          stroke="#FFFDF2"
          strokeOpacity="0.45"
          strokeWidth="1.1"
        />

        {/* Rotring-inspired Signature Ink Indicator Ring */}
        <rect x="96" y="-5.9" width="3.8" height="11.8" fill={ink.collarAccent} />

        {/* Faceted Hexagonal Matte-Slate Architectural Barrel (x = 99.8 to 260) */}
        <path
          d="M 99.8 -5.75 L 258 -5.75 L 260.5 -4.4 L 260.5 4.4 L 258 5.75 L 99.8 5.75 Z"
          fill={`url(#${g('archSlate')})`}
        />
        {/* Crisp architectural hex facet lines */}
        <line x1="101" y1="-2.65" x2="257" y2="-2.65" stroke="#FFFFFF" strokeOpacity="0.24" strokeWidth="1.0" />
        <line x1="101" y1="2.55" x2="257" y2="2.55" stroke="#000000" strokeOpacity="0.48" strokeWidth="0.8" />

        {/* Exposed Precision Ink-Level Sight Window */}
        <rect x="108" y="-2.2" width="24" height="4.4" rx="1.6" fill="#0B0E14" stroke="#64748B" strokeWidth="0.5" />
        <rect x="109.2" y="-1.4" width="17.5" height="2.8" rx="1" fill={ink.color} />
        <line x1="110" y1="-0.8" x2="126" y2="-0.8" stroke="#FFFFFF" strokeOpacity="0.42" strokeWidth="0.55" />

        {/* Engraved Millimeter Calibration Rule Ticks on Barrel */}
        {Array.from({ length: 11 }).map((_, i) => {
          const tx = 142 + i * 5.2;
          const tall = i % 5 === 0;
          return (
            <line
              key={i}
              x1={tx}
              y1={tall ? -4.9 : -4.4}
              x2={tx}
              y2={tall ? -2.9 : -3.2}
              stroke="#E2E8F0"
              strokeOpacity="0.5"
              strokeWidth="0.55"
            />
          );
        })}

        {/* Machined Brass Finial Ring & Steel Push-Knock */}
        <rect x="249" y="-5.75" width="4.5" height="11.5" fill={`url(#${g('archBrass')})`} />
        <rect x="260.5" y="-3.7" width="9.5" height="7.4" rx="1.2" fill={`url(#${g('archSteel')})`} />

        {/* Clip cast shadow */}
        <path d="M 176 -5.5 L 250 -5.5 L 250 -4.2 L 176 -4.2 Z" fill="#05070B" fillOpacity="0.52" />
        {/* Ultra-crisp Architectural Brushed Steel Clip */}
        <path
          d="M 251 -5.7 L 176 -6.7 C 173 -6.8 172 -7.4 172 -8.0 C 172 -8.6 173.5 -9.0 177 -9.0 L 250 -8.1 C 253 -8.1 254 -7.1 253 -5.7 Z"
          fill={`url(#${g('archSteel')})`}
        />
      </>
    );
  }

  // 5. ATELIER IVORY & BRASS — Pearl Japanese urushi lacquer & satin brass
  if (penModel === 'brass') {
    return (
      <>
        <defs>
          <linearGradient id={g('goldNib')} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFF7DC" />
            <stop offset="26%" stopColor="#EAD093" />
            <stop offset="56%" stopColor="#B8934A" />
            <stop offset="82%" stopColor="#DFC27C" />
            <stop offset="100%" stopColor="#7C5E24" />
          </linearGradient>
          <linearGradient id={g('satinBrass')} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#F9EBC4" />
            <stop offset="22%" stopColor="#E6CA86" />
            <stop offset="50%" stopColor="#B9954E" />
            <stop offset="84%" stopColor="#D7B873" />
            <stop offset="100%" stopColor="#7E6128" />
          </linearGradient>
          <linearGradient id={g('ivoryLacquer')} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#F2EFE8" />
            <stop offset="16%" stopColor="#FFFFFF" />
            <stop offset="32%" stopColor="#F5F2EB" />
            <stop offset="68%" stopColor="#D9D3C7" />
            <stop offset="90%" stopColor="#EAE5DC" />
            <stop offset="100%" stopColor="#B9B2A4" />
          </linearGradient>
        </defs>

        <circle cx="0.5" cy="0" r="1.15" fill={ink.color} />
        <path
          d="M 0.5 0 C 5.5 -1.1 10.5 -2.9 15.8 -3.8 C 21 -4.4 25.5 -3.9 31.5 -3.8 L 31.5 3.8 C 25.5 3.9 21 4.4 15.8 3.8 C 10.5 2.9 5.5 1.1 0.5 0 Z"
          fill={`url(#${g('goldNib')})`}
        />
        <path
          d="M 1.5 -0.25 C 7 -1.5 13 -3.2 18 -3.6 C 23 -3.9 27 -3.6 31 -3.5"
          fill="none"
          stroke="#FFFBEB"
          strokeWidth="0.65"
          strokeOpacity="0.85"
        />
        <line x1="1.1" y1="0" x2="18.2" y2="0" stroke={ink.color} strokeWidth="0.72" />
        <circle cx="19.1" cy="0" r="1.15" fill="#4A3815" />

        <path
          d="M 29.2 -3.8 C 33 -4.6 46 -5.7 77 -6.35 L 77 6.35 C 46 5.7 33 4.6 29.2 3.8 C 31.2 1.8 31.2 -1.8 29.2 -3.8 Z"
          fill={`url(#${g('satinBrass')})`}
        />
        <path
          d="M 32 -2.6 C 46 -3.5 62 -4.1 76 -4.4"
          fill="none"
          stroke="#FFFDF5"
          strokeOpacity="0.55"
          strokeWidth="1.05"
          strokeLinecap="round"
        />

        <rect x="77" y="-6.4" width="1.6" height="12.8" fill={`url(#${g('satinBrass')})`} />
        <rect x="78.6" y="-6.42" width="3.4" height="12.84" fill={ink.collarAccent} />
        <rect x="78.8" y="-4.7" width="3.0" height="1.5" rx="0.5" fill="#FFFFFF" fillOpacity="0.4" />
        <rect x="82" y="-6.45" width="1.8" height="12.9" fill={`url(#${g('satinBrass')})`} />

        <path
          d="M 83.8 -6.45 C 118 -6.75 186 -6.55 244 -5.75 C 258 -5.5 267 -3.1 267 0 C 267 3.1 258 5.5 244 5.75 C 186 6.55 118 6.75 83.8 6.45 Z"
          fill={`url(#${g('ivoryLacquer')})`}
          stroke="#C8C1B4"
          strokeWidth="0.45"
        />
        <path
          d="M 87 -4.2 C 132 -4.5 196 -4.3 246 -3.6"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="1.9"
          strokeOpacity="0.9"
          strokeLinecap="round"
        />
        <rect x="152" y="-6.6" width="2.4" height="13.2" fill={`url(#${g('satinBrass')})`} />
        <path
          d="M 253 -5.25 C 258 -4.85 263 -3.6 265.4 -1.9 L 265.4 1.9 C 263 3.6 258 4.85 253 5.25 Z"
          fill={`url(#${g('satinBrass')})`}
        />
        <path d="M 164 -6.0 L 245 -5.3 L 245 -4.1 L 164 -4.8 Z" fill="#8C8373" fillOpacity="0.32" />
        <path
          d="M 250 -5.4 L 168 -7.2 C 162 -7.35 159.5 -8.0 159.5 -8.75 C 159.5 -9.5 162.5 -9.95 168.5 -9.85 L 246 -8.15 C 250.5 -8.05 252.5 -7.0 251.8 -5.35 Z"
          fill={`url(#${g('satinBrass')})`}
        />
        <path
          d="M 164 -9.15 L 247 -7.5"
          fill="none"
          stroke="#FFFDF5"
          strokeWidth="0.7"
          strokeOpacity="0.85"
          strokeLinecap="round"
        />
      </>
    );
  }

  // 6. OBSIDIAN STUDIO (default 'fountain') — Sleek anodized graphite & brushed rhodium
  return (
    <>
      <defs>
        <linearGradient id={g('sleekNibGrad')} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="22%" stopColor="#E6EBF3" />
          <stop offset="44%" stopColor="#AEB7C7" />
          <stop offset="58%" stopColor="#7C8596" />
          <stop offset="80%" stopColor="#D4DCE8" />
          <stop offset="100%" stopColor="#586171" />
        </linearGradient>
        <linearGradient id={g('nibAccentGrad')} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#F5E7C8" />
          <stop offset="48%" stopColor="#D3B782" />
          <stop offset="100%" stopColor="#9A7E4B" />
        </linearGradient>
        <linearGradient id={g('sleekGripGrad')} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#464E5E" />
          <stop offset="18%" stopColor="#7A8499" />
          <stop offset="32%" stopColor="#3B4250" />
          <stop offset="62%" stopColor="#1E222B" />
          <stop offset="88%" stopColor="#2F3542" />
          <stop offset="100%" stopColor="#14171F" />
        </linearGradient>
        <linearGradient id={g('sleekBarrelGrad')} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#262B36" />
          <stop offset="15%" stopColor="#525A6B" />
          <stop offset="26%" stopColor="#2E3442" />
          <stop offset="54%" stopColor="#151820" />
          <stop offset="78%" stopColor="#0E1016" />
          <stop offset="93%" stopColor="#2A303D" />
          <stop offset="100%" stopColor="#12151C" />
        </linearGradient>
        <linearGradient id={g('inkRingGrad')} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.45" />
          <stop offset="28%" stopColor={ink.collarAccent} stopOpacity="0.95" />
          <stop offset="70%" stopColor={ink.color} stopOpacity="1" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.7" />
        </linearGradient>
        <linearGradient id={g('sleekPalladium')} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="28%" stopColor="#E4E9F2" />
          <stop offset="56%" stopColor="#949EB0" />
          <stop offset="84%" stopColor="#D6DCE8" />
          <stop offset="100%" stopColor="#656E80" />
        </linearGradient>
        <linearGradient id={g('barrelSheen')} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.06" />
          <stop offset="18%" stopColor="#FFFFFF" stopOpacity="0.28" />
          <stop offset="75%" stopColor="#FFFFFF" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.04" />
        </linearGradient>
      </defs>

      <circle cx="0.4" cy="0" r="1.15" fill={ink.color} />
      <circle cx="0.9" cy="-0.2" r="0.45" fill="#FFFFFF" fillOpacity="0.7" />

      <path
        d="M 0.5 0 C 5.5 -1.1 10.5 -2.9 15.5 -3.7 C 20.5 -4.4 25.5 -3.9 31.5 -3.8 L 31.5 3.8 C 25.5 3.9 20.5 4.4 15.5 3.7 C 10.5 2.9 5.5 1.1 0.5 0 Z"
        fill={`url(#${g('sleekNibGrad')})`}
      />
      <path
        d="M 9.5 -1.6 C 14.5 -2.7 21.5 -2.8 28.5 -2.6 L 28.5 -1.8 C 21.5 -2.0 15.0 -1.9 10.5 -1.1 Z"
        fill={`url(#${g('nibAccentGrad')})`}
        opacity="0.78"
      />
      <path
        d="M 9.5 1.6 C 14.5 2.7 21.5 2.8 28.5 2.6 L 28.5 1.8 C 21.5 2.0 15.0 1.9 10.5 1.1 Z"
        fill={`url(#${g('nibAccentGrad')})`}
        opacity="0.55"
      />
      <path
        d="M 1.4 -0.25 C 7 -1.5 13 -3.2 18 -3.6 C 23 -3.9 27 -3.6 31 -3.5"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="0.65"
        strokeOpacity="0.82"
      />
      <line x1="1.1" y1="0" x2="18.2" y2="0" stroke={ink.color} strokeWidth="0.75" strokeLinecap="round" />
      <circle cx="19.1" cy="0" r="1.15" fill="#181C24" />
      <circle cx="18.9" cy="-0.3" r="0.35" fill="#FFFFFF" fillOpacity="0.45" />

      <path
        d="M 29.2 -3.8 C 33 -4.6 46 -5.7 78 -6.35 L 78 6.35 C 46 5.7 33 4.6 29.2 3.8 C 31.2 1.8 31.2 -1.8 29.2 -3.8 Z"
        fill={`url(#${g('sleekGripGrad')})`}
      />
      <path
        d="M 32 -2.6 C 46 -3.5 62 -4.1 77 -4.4"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.28"
        strokeWidth="1.05"
        strokeLinecap="round"
      />
      <rect x="78" y="-6.38" width="1.4" height="12.76" fill={`url(#${g('sleekPalladium')})`} />
      <rect x="79.4" y="-6.42" width="3.8" height="12.84" fill={`url(#${g('inkRingGrad')})`} />
      <rect x="79.7" y="-4.8" width="3.2" height="1.5" rx="0.6" fill="#FFFFFF" fillOpacity="0.45" />
      <rect x="83.2" y="-6.45" width="1.6" height="12.9" fill={`url(#${g('sleekPalladium')})`} />

      <path
        d="M 84.8 -6.45 C 118 -6.75 186 -6.55 244 -5.75 C 258 -5.5 268 -3.1 268 0 C 268 3.1 258 5.5 244 5.75 C 186 6.55 118 6.75 84.8 6.45 Z"
        fill={`url(#${g('sleekBarrelGrad')})`}
      />
      <path
        d="M 87 -4.25 C 132 -4.55 196 -4.35 247 -3.65"
        fill="none"
        stroke={`url(#${g('barrelSheen')})`}
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <line x1="154" y1="-6.6" x2="154" y2="6.6" stroke="#090B0F" strokeOpacity="0.65" strokeWidth="0.7" />
      <path
        d="M 254 -5.25 C 259 -4.85 264 -3.6 266.2 -1.9 L 266.2 1.9 C 264 3.6 259 4.85 254 5.25 Z"
        fill={`url(#${g('sleekPalladium')})`}
        opacity="0.9"
      />
      <path d="M 164 -6.0 L 245 -5.3 L 245 -4.1 L 164 -4.8 Z" fill="#05070B" fillOpacity="0.52" />
      <path
        d="M 250 -5.4 L 168 -7.2 C 162 -7.35 159.5 -8.0 159.5 -8.75 C 159.5 -9.5 162.5 -9.95 168.5 -9.85 L 246 -8.15 C 250.5 -8.05 252.5 -7.0 251.8 -5.35 Z"
        fill={`url(#${g('sleekPalladium')})`}
      />
      <path
        d="M 164 -9.15 L 247 -7.5"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="0.75"
        strokeOpacity="0.85"
        strokeLinecap="round"
      />
    </>
  );
}

/**
 * Compact horizontal SVG preview of any pen model for the Writing Studio panel.
 */
export function PenMiniPreview({
  penModel,
  inkId,
}: {
  penModel: PenModelId;
  inkId: InkId;
}) {
  const uid = useId().replace(/:/g, '');
  const viewBox = penModel === 'quill' ? '-2 -24 294 42' : '-2 -14 282 28';
  return (
    <svg
      width="112"
      height="20"
      viewBox={viewBox}
      className="block shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <PenArtwork penModel={penModel} inkId={inkId} idPrefix={`mini-${uid}`} />
    </svg>
  );
}

interface SleekPenProps {
  penModel: PenModelId;
  inkId: InkId;
  isIdle: boolean;
  penRef: React.RefObject<HTMLDivElement | null>;
  shadowRef: React.RefObject<HTMLDivElement | null>;
  contactShadowRef: React.RefObject<HTMLDivElement | null>;
}

export const SleekPen = forwardRef<HTMLDivElement, SleekPenProps>(function SleekPen(
  { penModel, inkId, isIdle, penRef, shadowRef, contactShadowRef },
  _ref
) {
  const uid = useId().replace(/:/g, '');
  const isQuill = penModel === 'quill';
  const isThick = penModel === 'meister' || penModel === 'gothic';

  // Tailored ambient shadow silhouette per instrument
  const shadowPath = isQuill
    ? 'M 2 0 C 26 -3 68 -4 96 -12 C 138 -20 202 -20 278 -4 C 242 8 176 13 108 8 C 68 4 28 3 2 0 Z'
    : isThick
    ? 'M 2 0 C 20 -4.5 52 -8.2 98 -9.4 L 246 -8.4 C 266 -7.6 278 -4.0 278 0 C 278 4.0 266 7.6 246 8.4 L 98 9.4 C 52 8.2 20 4.5 2 0 Z'
    : 'M 2 0 C 18 -3.5 46 -6.2 92 -7.2 L 240 -6.4 C 260 -6.0 272 -3.2 272 0 C 272 3.2 260 6.0 240 6.4 L 92 7.2 C 46 6.2 18 3.5 2 0 Z';

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-visible select-none"
      aria-hidden="true"
    >
      <div className="absolute inset-0 overflow-hidden rounded-[9px]">
        {/* Layer A: Crisp micro contact shadow directly beneath the nib tip */}
        <div
          ref={contactShadowRef}
          className="absolute left-0 top-0 will-change-transform"
          style={{
            transformOrigin: '0px 0px',
            transform: 'translate3d(88px, 124px, 0)',
            opacity: 0.32,
          }}
        >
          <svg
            width="36"
            height="16"
            viewBox="-4 -8 36 16"
            className="overflow-visible"
            style={{ display: 'block', marginTop: '-8px', marginLeft: '-4px' }}
          >
            <defs>
              <radialGradient id={`contact-${uid}`} cx="22%" cy="50%" r="65%">
                <stop offset="0%" stopColor="#0B1120" stopOpacity="0.44" />
                <stop offset="55%" stopColor="#0B1120" stopOpacity="0.14" />
                <stop offset="100%" stopColor="#0B1120" stopOpacity="0" />
              </radialGradient>
            </defs>
            <ellipse cx="7" cy="1.2" rx="10.5" ry="3.0" fill={`url(#contact-${uid})`} />
          </svg>
        </div>

        {/* Layer B: Soft elongated 3D ambient shadow across paper (zero-blur feathered layers for 60fps) */}
        <div
          ref={shadowRef}
          className="absolute left-0 top-0 will-change-transform"
          style={{
            transformOrigin: '0px 0px',
            transform: 'translate3d(88px, 124px, 0) rotate(-22deg)',
            opacity: 0.22,
          }}
        >
          <svg
            width="298"
            height="56"
            viewBox="0 -28 298 56"
            className="overflow-visible"
            style={{ display: 'block', marginTop: '-28px' }}
          >
            <defs>
              <linearGradient id={`ambient-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#0F172A" stopOpacity="0.28" />
                <stop offset="18%" stopColor="#0F172A" stopOpacity="0.18" />
                <stop offset="62%" stopColor="#0F172A" stopOpacity="0.08" />
                <stop offset="100%" stopColor="#0F172A" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={shadowPath} fill={`url(#ambient-${uid})`} opacity="0.28" transform="scale(1.03 1.45)" />
            <path d={shadowPath} fill={`url(#ambient-${uid})`} opacity="0.44" transform="scale(1.01 1.18)" />
            <path d={shadowPath} fill={`url(#ambient-${uid})`} opacity="0.72" />
          </svg>
        </div>
      </div>

      {/* Layer C: Active Luxury Pen Instrument — nib tip strictly anchored at (0, 0) */}
      <div
        ref={penRef}
        className="absolute left-0 top-0 will-change-transform"
        style={{
          transformOrigin: '0px 0px',
          transform: 'translate3d(88px, 124px, 0) rotate(-47deg)',
        }}
      >
        <div className={isIdle ? 'pen-idle-motion' : ''}>
          <svg
            width="294"
            height="56"
            viewBox="-2 -28 296 56"
            data-pen-art="true"
            className="overflow-visible"
            style={{ display: 'block', marginTop: '-28px', marginLeft: '-2px' }}
          >
            <PenArtwork penModel={penModel} inkId={inkId} idPrefix={`live-${uid}`} />
          </svg>
        </div>
      </div>
    </div>
  );
});
