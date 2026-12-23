import React, { useState } from 'react';
import { SupermarketId } from '../types';
import { SUPERMARKETS } from '../data/frenchMarket';

const OFFICIAL_DOMAINS: Record<SupermarketId, string> = {
  lidl: 'lidl.fr',
  leclerc: 'e.leclerc',
  carrefour: 'carrefour.fr',
  aldi: 'aldi.fr',
  intermarche: 'intermarche.com',
  auchan: 'auchan.fr',
  superu: 'coursesu.com',
};

interface Props {
  storeId: SupermarketId;
  size?: 'sm' | 'md';
  showName?: boolean;
}

export const SupermarketLogo: React.FC<Props> = ({
  storeId,
  size = 'sm',
  showName = true,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const store = SUPERMARKETS[storeId];
  const dim = size === 'sm' ? 'w-6 h-6' : 'w-8 h-8';
  const domain = OFFICIAL_DOMAINS[storeId];
  const logoUrl = `https://www.google.com/s2/favicons?domain=${domain}&sz=128`;

  return (
    <span className="inline-flex items-center gap-1.5 shrink-0">
      {!imgFailed ? (
        <img
          src={logoUrl}
          alt={store.name}
          loading="lazy"
          onError={() => setImgFailed(true)}
          className={`${dim} rounded-lg object-contain bg-white border border-[#E5DEC9] p-0.5 shrink-0`}
        />
      ) : (
        <span
          className={`${dim} rounded-lg inline-flex items-center justify-center text-[10px] font-black text-white shrink-0`}
          style={{ backgroundColor: store.color }}
        >
          {store.shortName.slice(0, 2).toUpperCase()}
        </span>
      )}
      {showName && (
        <span className="font-bold text-[#17261F] text-xs">{store.name}</span>
      )}
    </span>
  );
};
