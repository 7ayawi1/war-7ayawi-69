import type { SkillKey } from '../types/warera';
import {
  getGameItemImageSrc,
  getRarityMeta,
  getSkillIconSrc,
  type GameItemImageCode,
} from '../lib/wareraAssets';

interface GameItemIconProps {
  code: GameItemImageCode;
  tier?: number;
  alt: string;
  size?: 'sm' | 'md' | 'lg';
  showRarityLabel?: boolean;
}

export function GameItemIcon({
  code,
  tier,
  alt,
  size = 'md',
  showRarityLabel = false,
}: GameItemIconProps) {
  const rarity = tier ? getRarityMeta(tier) : null;
  const sizeClass =
    size === 'sm' ? 'h-8 w-8 p-1' : size === 'lg' ? 'h-14 w-14 p-1.5' : 'h-11 w-11 p-1';

  return (
    <div className="inline-flex items-center gap-2 shrink-0">
      <div
        className={`relative flex items-center justify-center rounded-lg border-2 ${sizeClass} ${
          rarity ? `${rarity.borderClass} ${rarity.bgClass}` : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
        }`}
      >
        <img
          src={getGameItemImageSrc(code)}
          alt={alt}
          className="h-full w-full object-contain select-none"
          loading="lazy"
        />
      </div>
      {showRarityLabel && rarity && (
        <span className={`text-[11px] font-semibold ${rarity.textClass}`}>
          {rarity.labelAr}
        </span>
      )}
    </div>
  );
}

interface SkillIconProps {
  skill: SkillKey;
  alt: string;
  size?: number;
}

export function SkillIcon({ skill, alt, size = 18 }: SkillIconProps) {
  return (
    <img
      src={getSkillIconSrc(skill)}
      alt={alt}
      width={size}
      height={size}
      className="shrink-0 object-contain select-none"
      loading="lazy"
    />
  );
}
