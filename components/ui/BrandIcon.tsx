import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Path, Rect, Circle, G, Defs, LinearGradient, Stop, Ellipse, Polygon, Text as SvgText } from 'react-native-svg';

// Map of subcategory IDs → brand logo renderer
// IDs from DB: Netflix=29, Disney+=30, Amazon Prime=31, Max=32,
//              Youtube Premium=33, Youtube Music=34, Spotify=35, SCRIBD=36

interface BrandIconProps {
  size?: number;
}

function NetflixIcon({ size = 32 }: BrandIconProps) {
  const s = size;
  return (
    <Svg width={s} height={s} viewBox="0 0 100 100">
      <Rect width="100" height="100" rx="12" fill="#141414" />
      <Path d="M25 15 L25 85 L42 85 L42 58 L58 85 L75 85 L75 15 L58 15 L58 42 L42 15 Z" fill="#E50914" />
    </Svg>
  );
}

function SpotifyIcon({ size = 32 }: BrandIconProps) {
  const s = size;
  return (
    <Svg width={s} height={s} viewBox="0 0 100 100">
      <Rect width="100" height="100" rx="50" fill="#1DB954" />
      <Path d="M30 38 Q50 28 72 35" stroke="white" strokeWidth="7" strokeLinecap="round" fill="none" />
      <Path d="M30 50 Q50 40 68 47" stroke="white" strokeWidth="6" strokeLinecap="round" fill="none" />
      <Path d="M30 62 Q50 52 65 58" stroke="white" strokeWidth="5" strokeLinecap="round" fill="none" />
    </Svg>
  );
}

function DisneyPlusIcon({ size = 32 }: BrandIconProps) {
  const s = size;
  return (
    <Svg width={s} height={s} viewBox="0 0 100 100">
      <Rect width="100" height="100" rx="12" fill="#040B1C" />
      {/* D */}
      <Path d="M12 28 L12 72 Q12 72 22 72 Q42 72 42 50 Q42 28 22 28 Z M22 36 Q34 36 34 50 Q34 64 22 64 L20 64 L20 36 Z" fill="#0063E5" />
      {/* i */}
      <Rect x="48" y="28" width="7" height="7" rx="1" fill="white" />
      <Rect x="48" y="40" width="7" height="32" rx="1" fill="white" />
      {/* + */}
      <Rect x="60" y="46" width="28" height="7" rx="3" fill="#0063E5" />
      <Rect x="70" y="36" width="7" height="27" rx="3" fill="#0063E5" />
    </Svg>
  );
}

function AmazonPrimeIcon({ size = 32 }: BrandIconProps) {
  const s = size;
  return (
    <Svg width={s} height={s} viewBox="0 0 100 100">
      <Rect width="100" height="100" rx="12" fill="#00A8E0" />
      {/* Prime play button simplified */}
      <Polygon points="35,28 75,50 35,72" fill="white" />
    </Svg>
  );
}

function MaxIcon({ size = 32 }: BrandIconProps) {
  const s = size;
  return (
    <Svg width={s} height={s} viewBox="0 0 100 100">
      <Defs>
        <LinearGradient id="maxGrad" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#002BE7" />
          <Stop offset="1" stopColor="#000AFF" />
        </LinearGradient>
      </Defs>
      <Rect width="100" height="100" rx="12" fill="url(#maxGrad)" />
      <Path d="M15 30 L15 70 L26 70 L26 50 L37 70 L50 70 L50 30 L39 30 L39 50 L28 30 Z" fill="white" />
      <Path d="M50 30 L61 70 L74 50 L87 70 L87 30 L76 30 L74 50 L61 30 Z" fill="white" />
    </Svg>
  );
}

function YoutubePremiumIcon({ size = 32 }: BrandIconProps) {
  const s = size;
  return (
    <Svg width={s} height={s} viewBox="0 0 100 100">
      <Rect width="100" height="100" rx="12" fill="#212121" />
      <Rect x="10" y="22" width="80" height="56" rx="14" fill="#FF0000" />
      <Polygon points="40,33 40,67 68,50" fill="white" />
    </Svg>
  );
}

function YoutubeMusicIcon({ size = 32 }: BrandIconProps) {
  const s = size;
  return (
    <Svg width={s} height={s} viewBox="0 0 100 100">
      <Rect width="100" height="100" rx="50" fill="#FF0000" />
      <Circle cx="50" cy="50" r="20" fill="white" />
      <Circle cx="50" cy="50" r="9" fill="#FF0000" />
      <Polygon points="45,41 45,59 63,50" fill="white" />
    </Svg>
  );
}

function ScribdIcon({ size = 32 }: BrandIconProps) {
  const s = size;
  return (
    <Svg width={s} height={s} viewBox="0 0 100 100">
      <Rect width="100" height="100" rx="12" fill="#1A7BFF" />
      {/* Simplified "S" */}
      <Path
        d="M62 32 Q38 28 35 42 Q32 54 50 57 Q66 60 64 72 Q62 82 38 80"
        stroke="white" strokeWidth="9" strokeLinecap="round" fill="none"
      />
    </Svg>
  );
}

// Map subcategory ID → component
const BRAND_MAP: Record<number, React.FC<BrandIconProps>> = {
  29: NetflixIcon,
  30: DisneyPlusIcon,
  31: AmazonPrimeIcon,
  32: MaxIcon,
  33: YoutubePremiumIcon,
  34: YoutubeMusicIcon,
  35: SpotifyIcon,
  36: ScribdIcon,
};

export function hasBrandIcon(subcategoryId?: number | null): boolean {
  return subcategoryId != null && subcategoryId in BRAND_MAP;
}

interface Props {
  subcategoryId: number;
  size?: number;
}

export function BrandIcon({ subcategoryId, size = 36 }: Props) {
  const Icon = BRAND_MAP[subcategoryId];
  if (!Icon) return null;
  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      <Icon size={size} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
