import { useEffect, useMemo, useRef, useState } from 'react';
import { useGameStore } from '../store/gameStore';
import { getFarmerAsset } from '../utils/assets';

type Direction = 'down' | 'up' | 'side';

interface FarmerPosition {
  top: number;
  left: number;
}

interface SpriteConfig {
  frameWidth: number;
  frameHeight: number;
  columns: number;
  rows: number;
  frameDuration: number;
  scale: number;
  moveDuration: number;
  rowMap: Record<Direction, number>;
}

const BASE_SPRITE_CONFIG: SpriteConfig = {
  frameWidth: 32,
  frameHeight: 32,
  columns: 4,
  rows: 3,
  frameDuration: 160,
  scale: 3,
  moveDuration: 1400,
  rowMap: {
    down: 0,
    up: 1,
    side: 2
  }
};

const SPRITE_CONFIG: Record<string, SpriteConfig> = {
  default: BASE_SPRITE_CONFIG,
  skin1: BASE_SPRITE_CONFIG,
  skin2: BASE_SPRITE_CONFIG
};

const MOVE_AREA = {
  topMin: 20,
  topMax: 80,
  leftMin: 18,
  leftMax: 82
};

const WANDER_INTERVAL = 3200;

export const Farmer = () => {
  const activeSkin = useGameStore((state) => state.activeSkin);
  const [position, setPosition] = useState<FarmerPosition>({ top: 50, left: 50 });
  const [direction, setDirection] = useState<Direction>('down');
  const [facingLeft, setFacingLeft] = useState(false);
  const [frame, setFrame] = useState(0);
  const [isWalking, setIsWalking] = useState(false);

  const positionRef = useRef(position);
  const stopTimeoutRef = useRef<number | null>(null);

  const spriteConfig = SPRITE_CONFIG[activeSkin] ?? BASE_SPRITE_CONFIG;
  const asset = useMemo(() => getFarmerAsset(activeSkin), [activeSkin]);

  useEffect(() => {
    positionRef.current = position;
  }, [position]);

  useEffect(() => {
    return () => {
      if (stopTimeoutRef.current) {
        window.clearTimeout(stopTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const wander = () => {
      const nextTop = MOVE_AREA.topMin + Math.random() * (MOVE_AREA.topMax - MOVE_AREA.topMin);
      const nextLeft = MOVE_AREA.leftMin + Math.random() * (MOVE_AREA.leftMax - MOVE_AREA.leftMin);
      const prev = positionRef.current;
      const deltaX = nextLeft - prev.left;
      const deltaY = nextTop - prev.top;
      const absX = Math.abs(deltaX);
      const absY = Math.abs(deltaY);

      if (absX > absY) {
        setDirection('side');
        setFacingLeft(deltaX < 0);
      } else if (deltaY < 0) {
        setDirection('up');
        setFacingLeft(false);
      } else {
        setDirection('down');
        setFacingLeft(false);
      }

      setIsWalking(true);
      setFrame(0);

      if (stopTimeoutRef.current) {
        window.clearTimeout(stopTimeoutRef.current);
      }
      stopTimeoutRef.current = window.setTimeout(() => {
        setIsWalking(false);
        setFrame(0);
      }, spriteConfig.moveDuration);

      setPosition({ top: nextTop, left: nextLeft });
    };

    const interval = window.setInterval(wander, WANDER_INTERVAL);
    wander();

    return () => window.clearInterval(interval);
  }, [spriteConfig.moveDuration]);

  useEffect(() => {
    if (!isWalking) {
      setFrame(0);
      return;
    }
    const ticker = window.setInterval(() => {
      setFrame((prev) => (prev + 1) % spriteConfig.columns);
    }, spriteConfig.frameDuration);
    return () => window.clearInterval(ticker);
  }, [isWalking, spriteConfig.columns, spriteConfig.frameDuration]);

  const rowIndex = spriteConfig.rowMap[direction] ?? 0;
  const scaledFrameWidth = spriteConfig.frameWidth * spriteConfig.scale;
  const scaledFrameHeight = spriteConfig.frameHeight * spriteConfig.scale;
  const sheetWidth = spriteConfig.frameWidth * spriteConfig.columns * spriteConfig.scale;
  const sheetHeight = spriteConfig.frameHeight * spriteConfig.rows * spriteConfig.scale;

  return (
    <div
      className="farmer"
      style={{ top: `${position.top}%`, left: `${position.left}%` }}
    >
      <div
        className="farmer-visual farmer-sprite"
        style={{
          width: scaledFrameWidth,
          height: scaledFrameHeight,
          backgroundImage: `url(${asset})`,
          backgroundSize: `${sheetWidth}px ${sheetHeight}px`,
          backgroundPosition: `-${frame * scaledFrameWidth}px -${rowIndex * scaledFrameHeight}px`,
          transform: facingLeft ? 'scaleX(-1)' : 'scaleX(1)'
        }}
      />
    </div>
  );
};
